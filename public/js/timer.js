// Chrono du vote. L'élément porte l'heure de fin ; un seul minuteur le met à jour.

import { h } from './dom.js';
import { formatDuration } from '../shared/game.js';
import { announce } from './effects.js';

const URGENT = 10;
const secondsLeft = (endsAt) => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
const classFor = (left) => (left <= URGENT ? 'chrono chrono-urgent' : 'chrono');
const textFor = (left) => (left ? formatDuration(left) : 'Temps écoulé');

// announceEnd : affiche « Temps écoulé ! » en grand (mode un seul téléphone).
export function chrono(endsAt, total, { announceEnd = false } = {}) {
  if (!endsAt || !total) return null;
  const left = secondsLeft(endsAt);
  return h('div', {
    class: classFor(left),
    role: 'timer',
    'data-key': `chrono-${endsAt}`,
    'data-ends': endsAt,
    'data-announce': announceEnd,
  },
    h('span', { class: 'chrono-time' }, textFor(left)),
    h('progress', { max: total, value: left, 'aria-hidden': 'true' }));
}

const announced = new Set();

setInterval(() => {
  for (const element of document.querySelectorAll('.chrono')) {
    const endsAt = Number(element.dataset.ends);
    const left = secondsLeft(endsAt);
    const text = element.querySelector('.chrono-time');
    if (text.textContent === textFor(left)) continue;
    text.textContent = textFor(left);
    element.querySelector('progress').value = left;
    element.className = classFor(left);
    if (left > 0 && left <= 5) navigator.vibrate?.(40);
    if (!left && 'announce' in element.dataset && !announced.has(endsAt)) {
      announced.add(endsAt);
      announce(['Temps écoulé !'], 1400);
    }
  }
}, 200);
