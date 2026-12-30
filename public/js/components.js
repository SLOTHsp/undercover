// Éléments communs aux deux modes de jeu.

import { h } from './dom.js';
import { LEVELS, DEBATE_TIME, formatDuration, minPlayers, shortVotes } from '../shared/game.js';

export const screen = (key, ...children) => h('main', { class: 'screen', 'data-key': key }, ...children);

// Demande un effet à l'arrivée sur cet écran.
export const withEffect = (element, effect) => {
  if (effect) element.dataset.fx = effect;
  return element;
};

export const winEffect = (winner) => (winner === 'joueurs' ? 'win-players' : 'win-hidden');

export const button = (label, onclick, { kind = 'primary', disabled = false, key, name } = {}) =>
  h('button', { type: 'button', class: `btn btn-${kind}`, onclick, disabled, 'data-key': key, 'aria-label': name }, label);

export const topbar = (backLabel, onBack, right) =>
  h('header', { class: 'topbar' },
    h('button', { type: 'button', class: 'link', onclick: onBack }, backLabel),
    right ? h('span', { class: 'muted' }, right) : null);

// En partie : l'étape à gauche, tout le secondaire rangé dans le menu.
export const gamebar = (label, onMenu) =>
  h('header', { class: 'topbar' },
    h('span', { class: 'muted' }, label),
    h('button', { type: 'button', class: 'link', onclick: onMenu }, 'Menu'));

// Contenu centré dans l'espace libre.
export const stage = (...children) => h('div', { class: 'stage' }, ...children);

// Les boutons d'un écran, toujours en bas, à portée de pouce.
export const actions = (...children) => {
  const shown = children.flat(Infinity).filter(Boolean);
  return shown.length ? h('div', { class: 'actions' }, shown) : null;
};

export const errorLine = (message) =>
  message ? h('p', { class: 'error', role: 'alert' }, message) : null;

// Bouton à confirmer : un premier appui demande confirmation.
export function confirmButton(ui, id, label, confirmLabel, action, render, kind = 'quiet', name) {
  const armed = ui.armed === id;
  return button(armed ? confirmLabel : label, () => {
    if (armed) {
      ui.armed = null;
      action();
    } else {
      ui.armed = id;
      setTimeout(() => {
        if (ui.armed === id) {
          ui.armed = null;
          render();
        }
      }, 4000);
    }
    render();
  }, { kind: armed ? `${kind} btn-danger` : kind, key: id, name: armed ? null : name });
}

// Contenu d’une carte : une question, le rôle de Mister White, ou les notes de qui a écrit.
function cardContent(card) {
  if (card.notes) {
    return card.notes.map(([label, text]) =>
      h('span', { class: 'card-note' }, h('span', { class: 'card-label' }, label), h('span', { class: 'card-text' }, text)));
  }
  return card.white
    ? [h('span', { class: 'card-question' }, 'Vous êtes Mister White'), h('span', {}, 'Vous n’avez pas de question. Bluffez.')]
    : h('span', { class: 'card-question' }, card.question);
}

// La carte secrète : fermée par défaut, un appui l’ouvre ou la referme.
// Fermée, elle est identique pour tout le monde.
export function secretCard(card, open, onToggle) {
  return h('button', {
    type: 'button',
    class: open ? 'card card-open' : 'card card-closed',
    'data-key': open ? 'open' : 'closed',
    'aria-expanded': String(open),
    onclick: onToggle,
  },
    open
      ? cardContent(card)
      : [h('span', { class: 'seal', 'aria-hidden': 'true' }, 'U'), h('span', { class: 'muted' }, 'Toucher pour lire')]);
}

// Sur les autres écrans, la carte reste à un appui.
export const cardLine = (card, open, onToggle) =>
  open
    ? secretCard(card, true, onToggle)
    : button(card.notes ? 'Revoir les questions' : 'Revoir ma question', onToggle, { kind: 'quiet' });

// Liste de joueurs à choisir (un seul, ou plusieurs pour une égalité).
export function playerPicker(players, selected, onPick, { youId } = {}) {
  return h('ul', { class: 'picker' },
    players.map((p) => {
      const active = selected.includes(p.id);
      return h('li', {},
        h('button', {
          type: 'button',
          class: active ? 'choice choice-active' : 'choice',
          'aria-pressed': String(active),
          onclick: () => onPick(p.id),
        }, h('span', {}, p.name), p.id === youId ? h('span', { class: 'muted' }, 'vous') : null));
    }));
}

function choices(label, options, isOn, onPick, disabled, inline = false) {
  return h('fieldset', { class: inline ? 'field field-row' : 'field' },
    h('legend', {}, label),
    h('div', { class: 'segmented' },
      options.map((o) =>
        h('button', {
          type: 'button',
          class: isOn(o.value) ? 'seg seg-active' : 'seg',
          'aria-pressed': String(isOn(o.value)),
          'aria-label': o.name,
          disabled: disabled || o.disabled,
          onclick: () => onPick(o.value),
        }, o.label))));
}

function stepper(label, value, { min, max, step }, format, onChange) {
  const arrow = (text, name, next) =>
    h('button', {
      type: 'button', class: 'step', 'aria-label': name,
      disabled: next < min || next > max,
      onclick: () => onChange(next),
    }, text);
  return h('fieldset', { class: 'field field-row' },
    h('legend', {}, label),
    h('div', { class: 'stepper' },
      arrow('−', 'Moins de temps', value - step),
      h('output', { 'aria-live': 'polite' }, format(value)),
      arrow('+', 'Plus de temps', value + step)));
}

export function settingsPanel({ settings, playerCount, onChange }) {
  const set = (changes) => onChange({ ...settings, ...changes });
  // Une option déjà choisie reste cliquable pour pouvoir l’enlever.
  const locked = (changes) => playerCount < minPlayers({ ...settings, ...changes });
  return h('section', { class: 'settings' },
    choices('Questions', [
      { value: 'catalogue', label: 'Catalogue' },
      { value: 'custom', label: 'Sur mesure' },
    ], (v) => v === settings.source, (source) => set({ source })),
    settings.source === 'custom'
      ? h('p', { class: 'muted', 'data-key': 'custom' }, 'Vous écrivez les deux questions et vous ne jouez pas.')
      : choices('Niveaux', LEVELS.map((l) => ({ value: l.id, label: l.label })),
          (id) => settings.levels.includes(id),
          (id) => {
            const levels = settings.levels.includes(id)
              ? settings.levels.filter((x) => x !== id)
              : [...settings.levels, id];
            if (levels.length) set({ levels });
          }),
    choices('Undercovers', [
      { value: 1, label: '1', name: 'Un undercover' },
      { value: 2, label: '2', name: 'Deux undercovers', disabled: settings.undercovers !== 2 && locked({ undercovers: 2 }) },
    ], (v) => v === settings.undercovers, (undercovers) => set({ undercovers }), false, true),
    choices('Mister White', [
      { value: false, label: 'Non', name: 'Sans Mister White' },
      { value: true, label: 'Oui', name: 'Avec Mister White', disabled: !settings.white && locked({ white: true }) },
    ], (v) => v === settings.white, (white) => set({ white }), false, true),
    choices('Fin de partie', [
      { value: false, label: 'Jusqu’au bout' },
      { value: true, label: `En ${shortVotes(settings)} votes` },
    ], (v) => v === settings.short, (short) => set({ short })),
    stepper('Chrono', settings.debateSeconds, DEBATE_TIME, formatDuration, (debateSeconds) => set({ debateSeconds })));
}

// Les invités lisent les réglages de l'hôte sans pouvoir les toucher.
export function settingsSummary(settings) {
  const row = (label, value) => h('div', {}, h('dt', {}, label), h('dd', {}, value));
  return h('dl', { class: 'summary' },
    row('Questions', settings.source === 'custom'
      ? 'Sur mesure'
      : LEVELS.filter((l) => settings.levels.includes(l.id)).map((l) => l.label).join(', ')),
    row('Undercovers', settings.undercovers),
    row('Mister White', settings.white ? 'Oui' : 'Non'),
    row('Fin de partie', settings.short ? `En ${shortVotes(settings)} votes` : 'Jusqu’au bout'));
}

export function questionForm(ui, onSubmit, error) {
  const field = (name, label, placeholder) =>
    h('label', { class: 'field' },
      h('span', {}, label),
      h('textarea', {
        name, rows: 3, maxlength: 240, placeholder,
        value: ui[name] ?? '',
        oninput: (e) => (ui[name] = e.target.value),
      }));
  return h('form', {
    onsubmit: (e) => {
      e.preventDefault();
      onSubmit({ common: ui.common ?? '', trap: ui.trap ?? '' });
    },
  },
    field('common', 'La question de tout le monde', 'Qui de nous pourrait sauter habillé dans la Garonne ?'),
    field('trap', 'La question de l’undercover', 'Qui de nous pourrait sauter nu dans la Garonne ?'),
    errorLine(error),
    h('button', { type: 'submit', class: 'btn btn-primary' }, 'Envoyer les questions'));
}

const nameOf = (players, id) => players.find((p) => p.id === id)?.name ?? '?';
const joined = (parts) => parts.filter(Boolean).join(' et ');

function remainingText({ undercovers, white }) {
  const who = joined([undercovers === 2 ? 'deux undercovers' : undercovers && 'un undercover', white && 'Mister White']);
  return who ? `Il reste ${who}.` : null;
}

// Ce que tout le monde voit quand l’hôte a indiqué qui sort.
export function resultSummary({ players, lastResult, remaining, votesLeft, settings }) {
  const { eliminatedId, role } = lastResult;
  const several = settings.undercovers > 1 || settings.white;
  const name = nameOf(players, eliminatedId);
  const found = role === 'undercover' || role === 'white';
  return [
    eliminatedId
      ? h('h1', { class: found ? 'verdict verdict-found' : 'verdict' }, found ? 'Démasqué\u00a0!' : 'Raté\u00a0!')
      : h('h1', { class: 'huge' }, 'Personne ne sort'),
    eliminatedId
      ? h('p', { class: 'lead' },
          role === 'white' ? `${name} était Mister White.`
          : role === 'undercover' ? `${name} était ${settings.undercovers > 1 ? 'un undercover' : 'l’undercover'}.`
          : `${name} était un joueur normal.`)
      : null,
    several || votesLeft !== null
      ? h('p', { class: 'muted' },
          [several ? remainingText(remaining) : null,
           votesLeft === null ? null : votesLeft === 1 ? 'Le prochain vote est le dernier.' : `Encore ${votesLeft} votes.`]
            .filter(Boolean).join(' '))
      : null,
  ];
}

// Mister White vient d’être démasqué : il peut encore gagner.
export const guessSummary = ({ players, lastResult }) => [
  h('h1', { class: 'verdict verdict-found' }, 'Démasqué\u00a0!'),
  h('p', { class: 'lead' }, `${nameOf(players, lastResult.eliminatedId)} était Mister White.`),
  h('p', { class: 'muted' }, 'Dernière chance : deviner à voix haute la question des joueurs.'),
];

export const guessButtons = (ui, render, onJudge) => [
  confirmButton(ui, 'found', 'Question trouvée', 'Confirmer : Mister White gagne', () => onJudge(true), render, 'secondary'),
  confirmButton(ui, 'missed', 'Raté', 'Confirmer : raté', () => onJudge(false), render, 'secondary'),
];

// L’hôte choisit qui sort, après un vote à voix haute.
export function eliminationButtons(ui, render, chosen, onEliminate) {
  return [
    button(chosen ? `Éliminer ${chosen.name}` : 'Choisissez une personne', () => onEliminate(chosen.id), { disabled: !chosen }),
    confirmButton(ui, 'nobody', 'Personne ne sort', 'Confirmer : personne ne sort', () => onEliminate(null), render),
  ];
}

// La suite après un vote. Seul le catalogue peut donner une nouvelle question.
export const nextTurnButtons = (source, onNext) =>
  source === 'custom'
    ? button('Continuer', () => onNext(true))
    : [button('Nouvelle question', () => onNext(false)),
       button('Garder la même question', () => onNext(true), { kind: 'secondary' })];

export function endSummary({ players, winner, history }) {
  const named = (role) => players.filter((p) => p.role === role).map((p) => p.name);
  const undercovers = named('undercover');
  const [white] = named('white');
  const several = undercovers.length > 1;
  const undercoverWord = several ? 'Les undercovers' : 'L’undercover';
  const reveal = (label, name) => [h('span', { class: 'reveal-label' }, label), h('span', { class: 'reveal-name' }, name)];
  return [
    h('div', { class: 'reveal' },
      h('h1', {},
        reveal(several ? 'Les undercovers étaient ' : 'L’undercover était ', undercovers.join(' et ')),
        white ? reveal(' Mister White était ', white) : null),
      h('p', { class: 'lead' },
        winner === 'joueurs' ? 'Les joueurs gagnent.'
        : winner === 'white' ? 'Mister White gagne.'
        : winner === 'infiltres' ? `${undercoverWord} et Mister White gagnent.`
        : several ? 'Les undercovers gagnent.' : 'L’undercover gagne.')),
    h('ol', { class: 'history' },
      (history || []).map((q) =>
        h('li', {},
          h('dl', {},
            h('dt', {}, 'Tout le monde'), h('dd', {}, q.common),
            h('dt', { class: 'accent' }, 'Undercover'), h('dd', {}, q.trap))))),
  ];
}
