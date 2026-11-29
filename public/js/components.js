// Éléments communs aux deux modes de jeu.

import { h } from './dom.js';
import { LEVELS, MIN_PLAYERS_TWO_UNDERCOVERS, VOTE_TIME, formatDuration } from '../shared/game.js';

export const screen = (key, ...children) => h('main', { class: 'screen', 'data-key': key }, ...children);

// Demande un effet à l'arrivée sur cet écran.
export const withEffect = (element, effect) => {
  if (effect) element.dataset.fx = effect;
  return element;
};

export const winEffect = (winner) => (winner === 'joueurs' ? 'win-players' : 'win-undercover');

export const button = (label, onclick, { kind = 'primary', disabled = false, key } = {}) =>
  h('button', { type: 'button', class: `btn btn-${kind}`, onclick, disabled, 'data-key': key }, label);

export const topbar = (backLabel, onBack, right) =>
  h('header', { class: 'topbar' },
    h('button', { type: 'button', class: 'link', onclick: onBack }, backLabel),
    right ? h('span', { class: 'muted' }, right) : null);

export const errorLine = (message) =>
  message ? h('p', { class: 'error', role: 'alert' }, message) : null;

// Bouton à confirmer : un premier appui demande confirmation.
export function confirmButton(ui, id, label, confirmLabel, action, render, kind = 'quiet') {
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
  }, { kind: armed ? 'danger' : kind, key: id });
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
      ? [h('span', { class: 'card-question' }, question), h('span', { class: 'card-hint' }, 'Toucher pour cacher')]
      : [h('span', { class: 'seal', 'aria-hidden': 'true' }, 'U'),
         h('span', { class: 'card-hint' }, 'Toucher pour lire votre question')]);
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

function segmented(label, options, value, onChange, disabled) {
  return h('fieldset', { class: 'field' },
    h('legend', {}, label),
    h('div', { class: 'segmented' },
      options.map((o) =>
        h('button', {
          type: 'button',
          class: o.value === value ? 'seg seg-active' : 'seg',
          'aria-pressed': String(o.value === value),
          disabled: disabled || o.disabled,
          onclick: () => onChange(o.value),
        }, o.label))));
}

function stepper(label, value, { max, step }, format, onChange, disabled) {
  const arrow = (text, name, next) =>
    h('button', {
      type: 'button',
      class: 'step',
      'aria-label': name,
      disabled: disabled || next < 0 || next > max,
      onclick: () => onChange(next),
    }, text);
  return h('fieldset', { class: 'field' },
    h('legend', {}, label),
    h('div', { class: 'stepper' },
      arrow('−', 'Moins de temps', value - step),
      h('output', { 'aria-live': 'polite' }, format(value)),
      arrow('+', 'Plus de temps', value + step)));
}

export function settingsPanel({ settings, playerCount, onChange, editable = true, gmOptions, gmId, onGm }) {
  const custom = settings.source === 'custom';
  const twoAllowed = playerCount >= MIN_PLAYERS_TWO_UNDERCOVERS;
  return h('section', { class: 'settings' },
    segmented('Les questions', [
      { value: 'catalogue', label: 'Catalogue' },
      { value: 'custom', label: 'Sur mesure' },
    ], settings.source, (source) => onChange({ ...settings, source }), !editable),
    custom
      ? h('label', { class: 'field', 'data-key': 'gm' },
          h('span', {}, 'Maître du jeu (il écrit les questions et ne joue pas)'),
          h('select', { value: gmId ?? '', disabled: !editable, onchange: (e) => onGm(e.target.value || null) },
            h('option', { value: '' }, 'Choisir une personne'),
            gmOptions.map((p) => h('option', { value: p.id, selected: p.id === gmId }, p.name))))
      : h('fieldset', { class: 'field', 'data-key': 'levels' },
          h('legend', {}, 'Niveaux'),
          h('div', { class: 'segmented' },
            LEVELS.map((level) => {
              const on = settings.levels.includes(level.id);
              return h('button', {
                type: 'button',
                class: on ? 'seg seg-active' : 'seg',
                'aria-pressed': String(on),
                disabled: !editable,
                onclick: () => {
                  const levels = on
                    ? settings.levels.filter((id) => id !== level.id)
                    : [...settings.levels, level.id];
                  if (levels.length) onChange({ ...settings, levels });
                },
              }, level.label);
            }))),
    segmented('Undercovers', [
      { value: 1, label: 'Un' },
      { value: 2, label: 'Deux', disabled: !twoAllowed && settings.undercovers !== 2 },
    ], settings.undercovers, (undercovers) => onChange({ ...settings, undercovers }), !editable),
    twoAllowed ? null : h('p', { class: 'muted small' },
      `Deux undercovers à partir de ${MIN_PLAYERS_TWO_UNDERCOVERS} joueurs.`),
    stepper('Chrono du vote', settings.voteSeconds, VOTE_TIME,
      (seconds) => (seconds ? formatDuration(seconds) : 'Sans chrono'),
      (voteSeconds) => onChange({ ...settings, voteSeconds }), !editable));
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

// Qui a désigné qui, regroupé par personne désignée.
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
          h('span', { class: 'muted' }, `désigné par ${voters.join(', ')}`)),
        h('span', { class: 'count', 'aria-label': `${voters.length} voix` }, voters.length))));
}

// Les joueurs encore en jeu, dans l'ordre de parole.
export function speakingOrder(players, turn) {
  const alive = players.filter((p) => p.alive);
  const first = (turn * 7 + alive.length * 3) % alive.length;
  return [...alive.slice(first), ...alive.slice(0, first)];
}

export const starterName = (players, turn) => speakingOrder(players, turn)[0]?.name;

// Après les doigts : chaque joueur a son propre choix à justifier.
export function pointingList(players, designations, turn) {
  return h('ol', { class: 'pointing' },
    speakingOrder(players, turn).map((p) => {
      const target = designations?.[p.id];
      return h('li', {},
        h('strong', {}, p.name),
        h('span', { class: 'finger', 'aria-label': 'pointe' }, '👉'),
        target
          ? h('span', { class: 'target' }, target === p.id ? 'soi-même' : nameOf(players, target))
          : h('span', { class: 'muted' }, 'personne'));
    }));
}

export function resultSummary(players, lastResult) {
  if (lastResult?.timeout) {
    return [
      h('p', { class: 'stamp' }, 'Trop tard !'),
      h('h1', {}, 'Temps écoulé'),
      h('p', { class: 'lead' }, 'Personne n’a voté à temps : personne n’est éliminé.'),
    ];
  }
  if (!lastResult?.eliminatedId) {
    return [
      h('p', { class: 'stamp' }, 'Égalité !'),
      h('h1', {}, 'Nouvelle égalité'),
      h('p', { class: 'lead' }, 'Personne n’est éliminé.'),
      ballotList(players, lastResult?.votes),
    ];
  }
  const name = nameOf(players, lastResult.eliminatedId);
  return [
    h('p', { class: lastResult.wasUndercover ? 'stamp stamp-found' : 'stamp' },
      lastResult.wasUndercover ? 'Démasqué !' : 'Raté !'),
    h('h1', {}, `${name} sort du jeu`),
    h('p', { class: lastResult.wasUndercover ? 'lead accent' : 'lead' },
      lastResult.wasUndercover
        ? `${name} était un undercover. Il en reste un à trouver.`
        : `${name} n’était pas l’undercover.`),
    ballotList(players, lastResult.votes),
  ];
}

export function endSummary({ players, winner, history, lastResult }) {
  const undercovers = players.filter((p) => p.undercover).map((p) => p.name);
  const several = undercovers.length > 1;
  const title = winner === 'joueurs'
    ? (several ? 'Les undercovers sont démasqués' : 'L’undercover est démasqué')
    : (several ? 'Les undercovers gagnent' : 'L’undercover gagne');
  return [
    h('h1', {}, title),
    h('div', { class: 'reveal' },
      h('p', {}, several ? 'Les undercovers étaient' : 'L’undercover était'),
      h('p', { class: 'reveal-name' }, undercovers.join(' et '))),
    h('ol', { class: 'history' },
      (history || []).map((q, i) =>
        h('li', {},
          history.length > 1 ? h('h2', {}, `Question ${i + 1}`) : null,
          h('dl', {},
            h('dt', {}, 'Pour les joueurs'), h('dd', {}, q.common),
            h('dt', { class: 'accent' }, several ? 'Pour les undercovers' : 'Pour l’undercover'),
            h('dd', {}, q.trap))))),
    lastResult?.votes && Object.keys(lastResult.votes).length
      ? [h('h2', {}, 'Dernier vote'), ballotList(players, lastResult.votes)]
      : null,
  ];
}
