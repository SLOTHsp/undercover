// Chrono des justifications : une barre qui se vide, sans temps affiché.
// L'élément porte l'heure de fin ; un seul minuteur le met à jour.

import { h } from './dom.js';
import { vibrate } from './effects.js';

const URGENT_MS = 10_000;
const msLeft = (endsAt) => Math.max(0, endsAt - Date.now());
const classFor = (left) => (left <= URGENT_MS ? 'chrono chrono-urgent' : 'chrono');
const buzzed = new WeakMap(); // dernière seconde signalée par une vibration

export function chrono(endsAt, total) {
  if (!endsAt || !total) return null;
  const left = msLeft(endsAt);
  return h('div', { class: classFor(left), 'data-key': `chrono-${endsAt}`, 'data-ends': endsAt },
    h('progress', { max: total * 1000, value: left, 'aria-label': 'Temps de débat restant' }));
}

setInterval(() => {
  for (const element of document.querySelectorAll('.chrono')) {
    const left = msLeft(Number(element.dataset.ends));
    element.querySelector('progress').value = left;
    element.className = classFor(left);
    const second = Math.ceil(left / 1000);
    if (second > 0 && second <= 5 && buzzed.get(element) !== second) {
      buzzed.set(element, second);
      vibrate(40);
    }
  }
}, 200);
