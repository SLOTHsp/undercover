// Effets de fête : décompte, bandeau et confettis.
// Ils flottent au-dessus de l'écran et ne changent rien à la partie.

import { h } from './dom.js';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let layers = [];
let timers = [];

// Le navigateur refuse de vibrer tant que la page n'a pas été touchée.
export function vibrate(ms) {
  if (navigator.userActivation?.hasBeenActive ?? true) navigator.vibrate?.(ms);
}

export function clearEffects() {
  timers.forEach(clearTimeout);
  timers = [];
  layers.forEach((layer) => layer.remove());
  layers = [];
}

function addLayer(layer) {
  document.body.append(layer);
  layers.push(layer);
  return layer;
}

// Affiche les mots un par un en grand. Un appui ferme le tout, sauf quand une
// suite est prévue (« then ») : un appui involontaire ne doit pas l'annuler.
export function announce(words, duration = 700, then = null) {
  clearEffects();
  const layer = addLayer(h('div', { class: 'fx-overlay', role: 'status', onclick: then ? null : clearEffects }));
  words.forEach((word, i) => {
    timers.push(setTimeout(() => {
      layer.replaceChildren(h('span', { class: word.length > 2 ? 'fx-word' : 'fx-number' }, word));
      vibrate(i === words.length - 1 ? 120 : 30);
    }, i * duration));
  });
  timers.push(setTimeout(() => {
    clearEffects();
    then?.();
  }, words.length * duration + 250));
}

// Changer d'écran pendant le décompte l'annule, sa suite comprise.
export const countdown = (then) => announce(['3', '2', '1', 'Pointez\u00a0!'], 700, then);

const COLORS = ['#cbab66', '#ede7da', '#e79aa6', '#7d2e40', '#7fb7b0'];

// Pluie de confettis, ou d'emojis quand on en donne.
function rain(symbols) {
  if (calm()) return;
  const layer = addLayer(h('div', { class: 'fx-rain', 'aria-hidden': 'true' }));
  const count = symbols ? 28 : 90;
  for (let i = 0; i < count; i++) {
    const piece = h('span', { class: symbols ? 'fx-emoji' : 'fx-confetti' }, symbols ? symbols[i % symbols.length] : null);
    piece.style.left = `${Math.random() * 100}%`;
    if (!symbols) piece.style.background = COLORS[i % COLORS.length];
    layer.append(piece);
    const drift = (Math.random() - 0.5) * 160;
    const spin = (Math.random() - 0.5) * (symbols ? 120 : 1080);
    piece.animate(
      [
        { transform: 'translate(0, -10vh) rotate(0deg)', opacity: 1 },
        { transform: `translate(${drift}px, 105vh) rotate(${spin}deg)`, opacity: 0.9 },
      ],
      {
        duration: 1800 + Math.random() * 1600,
        delay: 700 + Math.random() * 700,
        easing: 'cubic-bezier(0.25, 0.4, 0.55, 1)',
        fill: 'both',
      },
    );
  }
  timers.push(setTimeout(clearEffects, 5200));
}

const EFFECTS = {
  timeout: () => announce(['Temps écoulé\u00a0!'], 1300),
  point: () => !calm() && announce(['👉 Pointez\u00a0!'], 800),
  'win-players': () => rain(),
  'win-undercover': () => rain(['🕵️', '😈', '🤫']),
};

export function playEffect(name) {
  clearEffects();
  EFFECTS[name]?.();
}
