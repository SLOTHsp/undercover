import { h, mount } from './dom.js';
import { screen, button } from './components.js';
import { createSolo } from './solo.js';
import { createMulti } from './multi.js';
import { playEffect } from './effects.js';
import { keepAwake } from './awake.js';

// Dans l’appli Android, seul le mode un seul téléphone existe.
const inApp = location.hostname === 'appassets.androidplatform.net';
const root = document.getElementById('app');
let mode = 'home';

const render = () => {
  keepAwake(mode !== 'home');
  mount(root, mode === 'solo' ? solo.view() : mode === 'multi' ? multi.view() : home(), playEffect);
};

function go(next) {
  if (mode === 'solo') solo.hide();
  mode = next;
  history.replaceState(null, '', next === 'home' ? location.pathname : `${location.pathname}${location.search}#${next}`);
  if (next === 'multi') multi.open();
  render();
}

const goHome = () => go('home');
const solo = createSolo({ render, goHome });
const multi = createMulti({ render, goHome });

function home() {
  const step = (title, text) => h('li', {}, h('strong', {}, title), ' ', text);
  return screen('home',
    h('div', { class: 'hero' },
      h('h1', { class: 'title', 'aria-label': 'Undercover' },
        [...'Undercover'].map((letter) => h('span', { 'aria-hidden': 'true' }, letter))),
      h('p', { class: 'lead' }, 'Une seule question est différente. Personne ne sait qui l’a reçue.')),
    h('div', { class: 'modes' },
      inApp
        ? button('Jouer', () => go('solo'))
        : [button('Chacun son téléphone', () => go('multi')),
           button('Un seul téléphone', () => go('solo'), { kind: 'secondary' })]),
    h('details', { class: 'rules' },
      h('summary', {}, 'Comment jouer'),
      h('ol', {},
        step('Lisez en secret.', 'Tout le monde a la même question, sauf l’undercover, qui ne le sait pas.'),
        step('Désignez quelqu’un', 'tous en même temps, à voix haute ou du doigt.'),
        step('Justifiez-vous.', 'Quelqu’un dit des choses étranges ?'),
        step('Votez à voix haute.', 'L’hôte indique qui sort.')),
      h('p', {}, 'Mister White n’a pas de question, et il le sait. S’il est démasqué, il gagne en devinant celle des joueurs.')));
}

// Un lien d’invitation ouvre directement l’écran pour rejoindre.
const invite = inApp ? null : new URLSearchParams(location.search).get('partie');
if (invite) {
  mode = 'multi';
  multi.open(invite.slice(0, 4));
} else if (location.hash === '#solo' || (location.hash === '#multi' && !inApp)) {
  mode = location.hash.slice(1);
  if (mode === 'multi') multi.open();
}
render();

// Bouton retour d’Android : revient à l’accueil ; à l’accueil, l’appli passe en arrière-plan.
window.ucBack = () => {
  if (mode === 'home') return false;
  goHome();
  return true;
};

if (!inApp && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
