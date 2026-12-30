// Effets : fin du chrono et confettis de fin de partie.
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

// Affiche un message en grand. Un appui le ferme.
function announce(words, duration) {
  clearEffects();
  addLayer(h('div', { class: 'fx-overlay', role: 'status', onclick: clearEffects }, h('span', { class: 'fx-word' }, words)));
  vibrate(200);
  timers.push(setTimeout(clearEffects, duration));
}

// Le son doit être préparé pendant un appui, sinon le navigateur le bloque.
let audio = null;
export function prepareSound() {
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch {
    audio = null; // pas de son sur cet appareil
  }
}

// Trois notes de clochette.
function chime() {
  if (audio?.state !== 'running') return; // jamais touché depuis le chargement : silence
  [880, 1174.7, 1760].forEach((frequency, i) => {
    const start = audio.currentTime + i * 0.22;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.type = 'triangle';
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.6, start + 0.015);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
    tone.connect(volume).connect(audio.destination);
    tone.start(start);
    tone.stop(start + 1);
  });
}

// Uniquement les couleurs du jeu.
const FESTIVE = ['#cbab66', '#ede7da', '#e79aa6'];
const SHADY = ['#7d2e40', '#e79aa6', '#a3b3bd'];

function rain(colors) {
  if (calm()) return;
  const layer = addLayer(h('div', { class: 'fx-rain', 'aria-hidden': 'true' }));
  for (let i = 0; i < 70; i++) {
    const piece = h('span', { class: 'fx-confetti' });
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    layer.append(piece);
    const drift = (Math.random() - 0.5) * 160;
    const spin = (Math.random() - 0.5) * 1080;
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

const timeout = () => announce('Temps écoulé\u00a0!', 1800);

const EFFECTS = {
  timeout,
  // Sur le téléphone de l’hôte, avec le son.
  'timeout-host': () => {
    timeout();
    chime();
  },
  'win-players': () => rain(FESTIVE),
  'win-hidden': () => rain(SHADY),
};

export function playEffect(name) {
  clearEffects();
  EFFECTS[name]?.();
}
