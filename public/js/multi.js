// Mode plusieurs téléphones : l'écran reflète l'état envoyé par le serveur.

import { h, store } from './dom.js';
import * as G from '../shared/game.js';
import * as C from './components.js';
import { chrono } from './timer.js';
import { playEffect, prepareSound, vibrate } from './effects.js';

const SESSION = 'uc.session';
const NAME = 'uc.name';

function loadSocketClient() {
  if (window.io) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/socket.io/socket.io.js';
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      reject(new Error('indisponible'));
    };
    document.head.append(script);
  });
}

export function createMulti({ render, goHome }) {
  let socket = null;
  let state = null;
  let online = false;
  let busy = false;
  let acting = false;
  let ui = {};
  let uiKey = '';
  let form = { name: store.get(NAME) ?? '', code: '' };

  const session = () => store.get(SESSION, 'sessionStorage') ?? null;
  const lastSession = () => store.get(SESSION);
  const saveSession = (value) => {
    store.set(SESSION, value, 'sessionStorage');
    store.set(SESSION, value);
  };
  const update = (changes) => {
    Object.assign(ui, changes);
    render();
  };
  const reset = (error) => {
    state = null;
    ui = { error };
    uiKey = '';
    history.replaceState(null, '', location.pathname);
    render();
  };

  async function connect() {
    if (socket) return;
    await loadSocketClient();
    if (socket) return;
    socket = window.io({ reconnectionDelayMax: 3000 });
    socket.on('connect', () => {
      online = true;
      const current = session();
      if (current) resume(current);
      render();
    });
    socket.on('disconnect', () => {
      online = false;
      render();
    });
    socket.on('state', (next) => {
      const g = next.game;
      const before = state?.game;
      // Le serveur donne le temps restant : l'horloge du téléphone n'a pas besoin d'être juste.
      if (g) {
        g.clockEndsAt = g.clockLeft === null ? null : Date.now() + g.clockLeft;
        // Même chrono : on garde l'heure de fin connue, sans petits sauts à chaque message.
        if (g.clockEndsAt && Math.abs(g.clockEndsAt - before?.clockEndsAt) < 1000) g.clockEndsAt = before.clockEndsAt;
      }
      state = next;
      const key = g ? `${g.phase}-${g.turn}` : 'lobby';
      if (key !== uiKey) {
        // Pendant le débat et le vote, un joueur garde sa carte comme il l'a laissée.
        // Celle de l'hôte se referme : c'est son écran que la table regarde.
        const playing = (x) => x && ['round', 'vote'].includes(x.phase);
        const same = playing(before) && playing(g) && before.turn === g.turn && !next.you.isHost;
        ui = { open: same ? ui.open : false, menu: ui.menu };
        uiKey = key;
      }
      render();
      if (g?.timedOut && g.phase === 'vote' && before?.phase === 'round') {
        playEffect(next.you.isHost ? 'timeout-host' : 'timeout');
      } else if (g?.card && g.alive && g.phase === 'round' && before?.questionNumber !== g.questionNumber) {
        vibrate(80); // nouvelle question
      }
    });
    socket.on('removed', () => {
      saveSession(null);
      reset('Vous avez quitté la partie.');
    });
  }

  const send = (event, payload) =>
    new Promise((resolve) => {
      // Une action faite hors ligne serait rejouée trop tard : on la refuse tout de suite.
      if (!socket.connected && (event === 'action' || event === 'leave')) {
        resolve({ ok: false, error: 'Connexion perdue. Réessayez dans un instant.' });
        return;
      }
      socket.timeout(8000).emit(event, payload, (timeout, reply) =>
        resolve(timeout ? { ok: false, error: 'Le serveur ne répond pas. Réessayez.' } : reply));
    });

  // Un serveur en veille met jusqu'à une minute à répondre : on patiente au lieu d'échouer.
  const whenConnected = () =>
    new Promise((resolve, reject) => {
      if (socket.connected) return resolve();
      const timer = setTimeout(() => {
        socket.off('connect', done);
        reject(new Error('timeout'));
      }, 75_000);
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      socket.once('connect', done);
    });

  async function resume(current) {
    const reply = await send('resume', current);
    if (!reply.ok) {
      saveSession(null);
      reset(reply.error);
    }
  }

  async function enter(event, payload) {
    if (busy) return;
    if (!G.cleanName(payload.name)) return update({ error: 'Écrivez votre prénom.' });
    busy = true;
    update({ error: null, slow: false });
    const slow = setTimeout(() => update({ slow: true }), 4000);
    try {
      await connect();
      await whenConnected();
      const reply = await send(event, payload);
      // Code du lien périmé : on laisse en écrire un autre.
      if (!reply.ok) update({ error: reply.error, askCode: ui.askCode || /code/.test(reply.error) });
      else {
        saveSession({ code: reply.code, token: reply.token });
        store.set(NAME, G.cleanName(payload.name));
        history.replaceState(null, '', `${location.pathname}?partie=${reply.code}`);
      }
    } catch {
      update({ error: 'Serveur injoignable. Vérifiez la connexion, ou jouez sur un seul téléphone.' });
    } finally {
      clearTimeout(slow);
      busy = false;
      ui.slow = false;
      render();
    }
  }

  // Ouvrir sa carte prévient l'hôte qu'on l'a lue.
  function toggleCard() {
    update({ open: !ui.open });
    const { game } = state;
    if (ui.open && game.alive && ui.read !== game.questionNumber) {
      ui.read = game.questionNumber;
      send('action', { type: 'read' });
    }
  }

  // Une action à la fois : un double appui n'envoie rien de plus.
  async function act(action) {
    if (acting) return;
    acting = true;
    if (state.you.isHost) prepareSound();
    const reply = await send('action', action);
    acting = false;
    update({ error: reply.ok ? null : reply.error });
  }

  // Les réglages s'affichent tout de suite, même si le réseau traîne.
  async function changeSettings(settings) {
    state.settings = settings;
    render();
    const reply = await send('action', { type: 'settings', settings });
    if (!reply.ok) update({ error: reply.error });
  }

  async function leave() {
    await send('leave', {});
    saveSession(null);
    reset(null);
    goHome();
  }

  // Onglet fermé puis lien rouvert : on reprend sa place sans rien demander.
  async function comeBack(last) {
    busy = true;
    render();
    try {
      await connect();
      await whenConnected();
      const reply = await send('resume', { ...last, soft: true });
      if (reply.ok) store.set(SESSION, last, 'sessionStorage');
      else if (!/ailleurs/.test(reply.error)) store.set(SESSION, null);
    } catch {
      ui.error = 'Serveur injoignable. Réessayez dans un instant.';
    }
    busy = false;
    render();
  }

  // Appelé à l'ouverture de l'écran.
  async function open(code) {
    if (code) form.code = code.toUpperCase();
    const saved = session();
    if (saved && (!code || saved.code === form.code)) {
      try {
        await connect();
      } catch {
        update({ error: 'Serveur injoignable.' });
      }
    } else {
      if (saved) store.set(SESSION, null, 'sessionStorage');
      const last = lastSession();
      if (code && last?.code === form.code) await comeBack(last);
    }
    render();
  }

  function entry() {
    const previous = lastSession();
    const input = (name, props) =>
      h('input', { ...props, value: form[name], oninput: (e) => (form[name] = e.target.value) });
    const invited = Boolean(new URLSearchParams(location.search).get('partie')) && !ui.askCode;
    return C.screen('entry',
      C.topbar('Accueil', goHome),
      h('h1', {}, invited ? 'Rejoindre la partie' : 'Chacun son téléphone'),
      h('form', {
        onsubmit: (e) => {
          e.preventDefault();
          if (form.code.trim()) enter('join', { name: form.name, code: form.code });
          else update({ error: 'Écrivez le code de la partie, ou créez-en une nouvelle.' });
        },
      },
        h('label', { class: 'field' }, h('span', {}, 'Votre prénom'),
          input('name', { maxlength: G.NAME_MAX, autocomplete: 'nickname' })),
        invited ? null : h('label', { class: 'field', 'data-key': 'code' }, h('span', {}, 'Code de la partie'),
          input('code', { class: 'code-input', maxlength: 4, autocomplete: 'off', autocapitalize: 'characters' })),
        C.errorLine(ui.error),
        ui.slow ? h('p', { class: 'muted', role: 'status' }, 'Le serveur se réveille, cela peut prendre une minute…') : null,
        h('button', { type: 'submit', class: 'btn btn-primary', disabled: busy }, busy ? 'Connexion…' : 'Rejoindre')),
      invited ? null : C.button('Créer une partie', () => enter('create', { name: form.name }), { kind: 'secondary', disabled: busy }),
      previous && (!invited || previous.code === form.code)
        ? C.button(`Reprendre la partie ${previous.code}`, async () => {
            store.set(SESSION, previous, 'sessionStorage');
            try {
              await connect();
              if (online) await resume(previous);
            } catch {
              update({ error: 'Serveur injoignable.' });
            }
          }, { kind: 'quiet' })
        : null);
  }

  const link = () => `${location.origin}${location.pathname}?partie=${state.code}`;

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: 'Undercover', text: `Rejoins ma partie ${state.code}`, url: link() });
      else {
        await navigator.clipboard.writeText(link());
        update({ copied: true });
      }
    } catch {
      update({ showLink: true });
    }
  }

  const invite = () => h('div', { class: 'invite' },
    h('p', { class: 'code', 'aria-label': `Code de la partie : ${state.code}` }, state.code),
    C.button(ui.copied ? 'Lien copié' : 'Partager le lien', share, { kind: 'secondary' }),
    ui.showLink ? h('p', { class: 'link-text' }, link()) : null);

  const leaveLink = () =>
    h('header', { class: 'topbar' },
      C.confirmButton(ui, 'leave', 'Quitter', 'Confirmer le départ', leave, render, 'link'));

  function lobby() {
    const { you, players, settings } = state;
    const custom = settings.source === 'custom';
    const host = players.find((p) => p.isHost);
    // Sur mesure, l'hôte écrit les questions et ne joue pas.
    const count = players.filter((p) => p.connected && !(custom && p.isHost)).length;
    const problem = G.startProblem(settings, count);

    return C.screen('lobby',
      leaveLink(),
      invite(),
      state.notice ? h('p', { class: 'notice' }, state.notice) : null,
      h('ul', { class: 'roster', 'aria-label': `${players.length} joueurs` }, players.map((p) =>
        h('li', { class: p.connected ? '' : 'away' },
          h('span', {}, p.name,
            p.connected ? null : h('span', { class: 'tag' }, 'absent'),
            p.connected && p.id === you.id ? h('span', { class: 'tag' }, 'vous') : null),
          you.isHost && p.id !== you.id
            ? C.confirmButton(ui, `kick-${p.id}`, '×', 'Retirer', () => act({ type: 'kick', playerId: p.id }), render, 'remove', `Retirer ${p.name}`)
            : null))),
      you.isHost
        ? C.settingsPanel({
            settings,
            playerCount: count,
            onChange: changeSettings,
          })
        : C.settingsSummary(settings),
      C.actions(
        C.errorLine(ui.error),
        you.isHost
          ? C.button(problem ?? 'Commencer la partie', () => act({ type: 'start' }), { disabled: Boolean(problem) })
          : h('p', { class: 'waiting' }, `${host?.name ?? 'L’hôte'} va lancer la partie.`)));
  }

  // Tout ce qui ne sert pas à jouer le tour en cours.
  function menu() {
    const { you, players, game } = state;
    const others = players.filter((p) => p.id !== you.id);
    return C.screen('menu',
      C.topbar('Retour', () => update({ menu: false })),
      invite(),
      you.isHost && others.length
        ? h('ul', { class: 'roster roster-wide' }, others.map((p) =>
            h('li', { class: p.connected ? '' : 'away' },
              h('span', {}, p.name,
                p.connected ? null : h('span', { class: 'tag' }, p.freed ? 'place libérée' : 'absent')),
              !p.connected && !p.freed
                ? h('button', { type: 'button', class: 'link', onclick: () => act({ type: 'free', playerId: p.id }) }, 'Libérer sa place')
                : null,
              p.connected
                ? C.confirmButton(ui, `host-${p.id}`, 'Rendre hôte', 'Confirmer', () => act({ type: 'passHost', playerId: p.id }), render, 'link', `Rendre ${p.name} hôte`)
                : null,
              C.confirmButton(ui, `kick-${p.id}`, '×', 'Exclure', () => act({ type: 'kick', playerId: p.id }), render, 'remove', `Exclure ${p.name}`))))
        : null,
      C.actions(
        C.errorLine(ui.error),
        you.isHost && game.phase !== 'end'
          ? C.confirmButton(ui, 'stop', 'Arrêter et revenir au salon', 'Confirmer l’arrêt', () => act({ type: 'lobby' }), render, 'secondary')
          : null,
        C.confirmButton(ui, 'leave', 'Quitter la partie', 'Confirmer le départ', leave, render)));
  }

  // Les notes de l'hôte qui a écrit les questions : cachées comme une carte, la table regarde son écran.
  function writerNotes(game) {
    const names = (role) => game.players.filter((p) => p.role === role).map((p) => p.name).join(' et ');
    return {
      notes: [
        ['Tout le monde', game.gmQuestion.common],
        [`Undercover : ${names('undercover')}`, game.gmQuestion.trap],
        ...(names('white') ? [['Mister White', names('white')]] : []),
      ],
    };
  }

  // Les joueurs n'ont que leur question ; l'hôte a les boutons.
  function play() {
    const { you, game, settings } = state;
    if (ui.menu) return menu();
    const { isHost } = you;
    const host = state.players.find((p) => p.isHost);
    const over = game.phase === 'end';
    const aside =
      !isHost && host && !host.connected ? `${host.name} mène la partie mais n’est plus connecté. Quelqu’un va prendre le relais.`
      : over || game.isGM || (game.inGame && game.alive) ? null
      : game.inGame ? 'Vous êtes hors jeu.' : 'Vous jouerez à la prochaine partie.';
    const wrap = (key, content, buttons) =>
      C.screen(key,
        C.gamebar(game.questionNumber ? `Question ${game.questionNumber}` : '', () => update({ menu: true, open: false })),
        h('p', { class: 'aside' }, aside),
        C.stage(content),
        C.actions(C.errorLine(ui.error), isHost ? buttons : null));
    const card = game.isGM && game.gmQuestion ? writerNotes(game) : game.card;
    const question = () => (card ? C.cardLine(card, ui.open, toggleCard) : null);

    if (game.phase === 'writing') {
      return isHost
        ? wrap('write', [
            h('h1', {}, 'À vous d’écrire'),
            C.questionForm(ui, (questions) => act({ type: 'write', ...questions }))])
        : wrap('patience', h('h1', { class: 'huge' }, 'Patience'));
    }

    if (game.phase === 'round' || (game.phase === 'vote' && !isHost)) {
      const alive = game.players.filter((p) => p.alive).length;
      const running = Boolean(game.clockEndsAt);
      return wrap(`play-${game.turn}`, [
        h('div', { class: 'clock' }, chrono(game.clockEndsAt, game.debateSeconds)),
        card ? C.secretCard(card, ui.open, toggleCard) : null,
        isHost ? h('p', { class: 'muted', role: 'status' }, game.read >= alive ? 'Tout le monde a lu.' : `${game.read} sur ${alive} ont lu.`) : null,
      ], [
        running ? null : C.button('Lancer le chrono', () => act({ type: 'startClock' })),
        C.button('Passer au vote', () => act({ type: 'startVote' }), { kind: running ? 'primary' : 'secondary' }),
      ]);
    }

    if (game.phase === 'vote') {
      const alive = game.players.filter((p) => p.alive);
      const chosen = alive.find((p) => p.id === ui.target);
      return wrap(`vote-${game.turn}`, [
        h('h1', {}, 'Qui sort ?'),
        C.playerPicker(alive, chosen ? [chosen.id] : [], (id) => update({ target: id }), { youId: you.id }),
        question(),
      ], C.eliminationButtons(ui, render, chosen, (targetId) => act({ type: 'eliminate', targetId })));
    }

    if (game.phase === 'guess') {
      return wrap('guess', C.guessSummary(game),
        C.guessButtons(ui, render, (found) => act({ type: 'guess', found })));
    }

    if (game.phase === 'result') {
      return wrap(`result-${game.turn}`, [C.resultSummary({ ...game, settings }), question()],
        C.nextTurnButtons(game.source, (sameQuestion) => act({ type: 'next', sameQuestion })));
    }

    return C.withEffect(wrap('end', C.endSummary(game),
      C.button('Nouvelle partie', () => act({ type: 'lobby' }))), C.winEffect(game.winner));
  }

  return {
    open,
    view: () => {
      const body = !state ? entry() : state.game ? play() : lobby();
      if (state && !online) {
        body.append(h('p', { class: 'offline', role: 'status', 'data-key': 'offline' }, 'Reconnexion…'));
      }
      return body;
    },
  };
}
