// Éléments communs aux deux modes de jeu.

import { h } from './dom.js';
import { LEVELS, MIN_PLAYERS_TWO_UNDERCOVERS, DEBATE_TIME, formatDuration } from '../shared/game.js';

export const screen = (key, ...children) => h('main', { class: 'screen', 'data-key': key }, ...children);

// Demande un effet à l'arrivée sur cet écran.
export const withEffect = (element, effect) => {
  if (effect) element.dataset.fx = effect;
  return element;
};

export const winEffect = (winner) => (winner === 'joueurs' ? 'win-players' : 'win-undercover');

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

// La carte secrète : fermée par défaut, un appui l’ouvre ou la referme.
export function secretCard(question, open, onToggle) {
  return h('button', {
    type: 'button',
    class: open ? 'card card-open' : 'card card-closed',
    'data-key': open ? 'open' : 'closed',
    'aria-expanded': String(open),
    onclick: onToggle,
  },
    open
      ? h('span', { class: 'card-question' }, question)
      : [h('span', { class: 'seal', 'aria-hidden': 'true' }, 'U'), h('span', { class: 'muted' }, 'Toucher pour lire')]);
}

// Après la désignation, la question reste à un appui, sans occuper l'écran.
export function questionLine(question, open, onToggle) {
  return h('button', { type: 'button', class: 'question-line', 'aria-expanded': String(open), onclick: onToggle },
    open ? h('span', { class: 'question-text' }, question) : 'Revoir ma question');
}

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

function stepper(label, value, { max, step }, format, onChange) {
  const arrow = (text, name, next) =>
    h('button', {
      type: 'button', class: 'step', 'aria-label': name,
      disabled: next < 0 || next > max,
      onclick: () => onChange(next),
    }, text);
  return h('fieldset', { class: 'field field-row' },
    h('legend', {}, label),
    h('div', { class: 'stepper' },
      arrow('−', 'Moins de temps', value - step),
      h('output', { 'aria-live': 'polite' }, format(value)),
      arrow('+', 'Plus de temps', value + step)));
}

const timeLabel = (seconds) => (seconds ? formatDuration(seconds) : 'Aucun');

export function settingsPanel({ settings, playerCount, onChange, gmOptions, gmId, onGm }) {
  const twoAllowed = playerCount >= MIN_PLAYERS_TWO_UNDERCOVERS;
  return h('section', { class: 'settings' },
    choices('Questions', [
      { value: 'catalogue', label: 'Catalogue' },
      { value: 'custom', label: 'Sur mesure' },
    ], (v) => v === settings.source, (source) => onChange({ ...settings, source })),
    settings.source === 'custom'
      ? h('label', { class: 'field', 'data-key': 'gm' },
          h('span', {}, 'Maître du jeu'),
          h('select', { value: gmId ?? '', onchange: (e) => onGm(e.target.value || null) },
            h('option', { value: '' }, 'Choisir une personne'),
            gmOptions.map((p) => h('option', { value: p.id, selected: p.id === gmId }, p.name))))
      : choices('Niveaux', LEVELS.map((l) => ({ value: l.id, label: l.label })),
          (id) => settings.levels.includes(id),
          (id) => {
            const levels = settings.levels.includes(id)
              ? settings.levels.filter((x) => x !== id)
              : [...settings.levels, id];
            if (levels.length) onChange({ ...settings, levels });
          }),
    choices('Undercovers', [
      { value: 1, label: '1', name: 'Un undercover' },
      { value: 2, label: '2', name: 'Deux undercovers', disabled: !twoAllowed && settings.undercovers !== 2 },
    ], (v) => v === settings.undercovers, (undercovers) => onChange({ ...settings, undercovers }), false, true),
    stepper('Chrono', settings.debateSeconds, DEBATE_TIME, timeLabel,
      (debateSeconds) => onChange({ ...settings, debateSeconds })));
}

// Les invités lisent les réglages de l'hôte sans pouvoir les toucher.
export function settingsSummary({ settings, gmName }) {
  const row = (label, value) => h('div', {}, h('dt', {}, label), h('dd', {}, value));
  return h('dl', { class: 'summary' },
    settings.source === 'custom'
      ? [row('Questions', 'Sur mesure'), row('Maître du jeu', gmName ?? 'À choisir')]
      : row('Questions', LEVELS.filter((l) => settings.levels.includes(l.id)).map((l) => l.label).join(', ')),
    row('Undercovers', settings.undercovers),
    row('Chrono', timeLabel(settings.debateSeconds)));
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

// Les votes, regroupés par personne visée.
export function ballotList(players, ballots) {
  const groups = new Map();
  for (const [voter, target] of Object.entries(ballots || {})) {
    if (!groups.has(target)) groups.set(target, []);
    groups.get(target).push(nameOf(players, voter));
  }
  const sorted = [...groups].sort((a, b) => b[1].length - a[1].length);
  if (!sorted.length) return null;
  return h('ul', { class: 'ballots' },
    sorted.map(([target, voters]) =>
      h('li', {},
        h('div', {},
          h('strong', {}, nameOf(players, target)),
          h('span', { class: 'muted' }, voters.join(', '))),
        h('span', { class: 'count', 'aria-label': `${voters.length} voix` }, voters.length))));
}

// Après les doigts : chaque joueur a son propre choix à justifier.
export function pointingList(players, designations) {
  return h('ul', { class: 'pointing' },
    players.filter((p) => p.alive).map((p) => {
      const target = designations?.[p.id];
      return h('li', {},
        h('span', {}, p.name),
        h('span', { class: 'arrow', role: 'img', 'aria-label': 'pointe' }),
        target
          ? h('strong', {}, target === p.id ? 'soi-même' : nameOf(players, target))
          : h('span', { class: 'muted' }, 'personne'));
    }));
}

export function resultSummary(players, lastResult) {
  if (!lastResult?.eliminatedId) {
    return [
      h('h1', { class: 'verdict' }, 'Égalité'),
      h('p', { class: 'lead' }, 'Personne n’est éliminé.'),
      ballotList(players, lastResult?.votes),
    ];
  }
  const name = nameOf(players, lastResult.eliminatedId);
  const found = lastResult.wasUndercover;
  return [
    h('h1', { class: found ? 'verdict verdict-found' : 'verdict' }, found ? 'Démasqué\u00a0!' : 'Raté\u00a0!'),
    h('p', { class: 'lead' },
      found ? `${name} était undercover. Il en reste un.` : `${name} n’était pas undercover et sort du jeu.`),
    ballotList(players, lastResult.votes),
  ];
}

// La suite après un vote. Seul le catalogue peut donner une nouvelle question.
export const nextTurnButtons = (source, onNext) =>
  source === 'custom'
    ? button('Continuer', () => onNext(true))
    : [button('Nouvelle question', () => onNext(false)),
       button('Garder la même question', () => onNext(true), { kind: 'secondary' })];

export function endSummary({ players, winner, history, lastResult }) {
  const undercovers = players.filter((p) => p.undercover).map((p) => p.name);
  const several = undercovers.length > 1;
  return [
    h('div', { class: 'reveal' },
      h('h1', {},
        h('span', { class: 'reveal-label' }, several ? 'Les undercovers étaient ' : 'L’undercover était '),
        h('span', { class: 'reveal-name' }, undercovers.join(' et '))),
      h('p', { class: 'lead' },
        winner === 'joueurs' ? 'Les joueurs gagnent.' : several ? 'Les undercovers gagnent.' : 'L’undercover gagne.')),
    h('ol', { class: 'history' },
      (history || []).map((q) =>
        h('li', {},
          h('dl', {},
            h('dt', {}, 'Tout le monde'), h('dd', {}, q.common),
            h('dt', { class: 'accent' }, 'Undercover'), h('dd', {}, q.trap))))),
    lastResult?.votes && Object.keys(lastResult.votes).length
      ? h('details', {}, h('summary', {}, 'Dernier vote'), ballotList(players, lastResult.votes))
      : null,
  ];
}
