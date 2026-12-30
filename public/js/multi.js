// Mode plusieurs téléphones : l'écran reflète l'état envoyé par le serveur.

import { h, store } from './dom.js';
import * as G from '../shared/game.js';
import * as C from './components.js';
import { chrono } from './timer.js';
import { vibrate } from './effects.js';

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
      // Le serveur donne le temps restant : l'horloge du téléphone n'a pas besoin d'être juste.
      if (next.game?.debateLeft != null) next.game.debateEndsAt = Date.now() + next.game.debateLeft;
      state = next;
      // Les choix en cours sont oubliés quand on change d'étape.
      const g = next.game;
      const key = g ? `${g.phase}-${g.questionNumber}-${Boolean(g.candidates)}` : 'lobby';
      if (key !== uiKey) {
        // La question se referme à chaque étape : les voisins de table ne la voient pas.
        ui = { question: g?.questionNumber, menu: ui.menu };
        uiKey = key;
        // Un petit signal quand c'est à vous de jouer (le téléphone est souvent posé).
        if (g?.inGame && g.alive && ['designation', 'debate', 'vote'].includes(g.phase)) vibrate(80);
      }
      render();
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

  async function act(action) {
    const reply = await send('action', action);
    update({ error: reply.ok ? null : reply.error });
  }

  async function leave() {
    await send('leave', {});
    saveSession(null);
    reset(null);
    goHome();
  }

  // Appelé à l'ouverture de l'écran.
  async function open(code) {
    if (code) form.code = code.toUpperCase();
    const saved = session();
    if (saved && (!code || saved.code === code.toUpperCase())) {
      try {
        await connect();
      } catch {
        update({ error: 'Serveur injoignable.' });
      }
    } else if (saved) {
      store.set(SESSION, null, 'sessionStorage');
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
      previous && !invited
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
    const { you, players, settings, gmId } = state;
    const custom = settings.source === 'custom';
    const ready = players.filter((p) => p.connected && !(custom && p.id === gmId));
    const host = players.find((p) => p.isHost);
    const blocker =
      custom && !players.some((p) => p.id === gmId && p.connected) ? 'Choisissez un maître du jeu.'
      : ready.length < G.MIN_PLAYERS ? `Il faut au moins ${G.MIN_PLAYERS} joueurs.`
      : ready.length > G.MAX_PLAYERS ? `${G.MAX_PLAYERS} joueurs maximum.`
      : null;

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
            playerCount: ready.length,
            onChange: (next) => act({ type: 'settings', settings: next }),
            gmOptions: players,
            gmId,
            onGm: (id) => act({ type: 'settings', settings, gmId: id }),
          })
        : C.settingsSummary({ settings, gmName: players.find((p) => p.id === gmId)?.name }),
      C.actions(
        C.errorLine(ui.error),
        you.isHost
          ? C.button(blocker ?? 'Commencer la partie', () => act({ type: 'start' }), { disabled: Boolean(blocker) })
          : h('p', { class: 'waiting' }, `${host?.name ?? 'L’hôte'} va lancer la partie.`)));
  }

  // Qui on attend : les noms aident la table à relancer le retardataire.
  const waitingFor = (alive, done) => {
    const late = alive.filter((p) => !done.includes(p.id));
    if (!late.length) return null;
    const away = (p) => (state.players.find((x) => x.id === p.id)?.connected === false ? `${p.name} (absent)` : p.name);
    const names = late.length > 4 ? `${late.slice(0, 3).map(away).join(', ')} et ${late.length - 3} autres` : late.map(away).join(', ');
    return h('p', { class: 'muted', role: 'status' }, `En attente de ${names}.`);
  };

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
              C.confirmButton(ui, `kick-${p.id}`, '×', 'Exclure', () => act({ type: 'kick', playerId: p.id }), render, 'remove', `Exclure ${p.name}`))))
        : null,
      C.actions(
        C.errorLine(ui.error),
        you.isHost && game.phase !== 'end'
          ? C.confirmButton(ui, 'stop', 'Arrêter et revenir au salon', 'Confirmer l’arrêt', () => act({ type: 'lobby' }), render, 'secondary')
          : null,
        C.confirmButton(ui, 'leave', 'Quitter la partie', 'Confirmer le départ', leave, render)));
  }

  function gmPanel(game) {
    if (!game.isGM || game.phase === 'end') return null;
    const names = game.players.filter((p) => p.undercover).map((p) => p.name).join(' et ');
    return h('dl', { class: 'gm' },
      h('dt', { class: 'accent' }, 'Undercover'), h('dd', {}, names),
      game.gmQuestion
        ? [h('dt', {}, 'Sa question'), h('dd', {}, game.gmQuestion.trap),
           h('dt', {}, 'Celle des autres'), h('dd', {}, game.gmQuestion.common)]
        : null);
  }

  function play() {
    const { you, game } = state;
    if (ui.menu) return menu();
    const host = state.players.find((p) => p.isHost);
    const alive = game.players.filter((p) => p.alive);
    const active = game.inGame && game.alive;
    const toggle = () => update({ open: !ui.open });
    const question = () => (game.myQuestion ? C.questionLine(game.myQuestion, ui.open, toggle) : null);
    const status = game.phase === 'end' || active || game.isGM ? null
      : h('p', { class: 'aside' }, game.inGame ? 'Vous êtes hors jeu.' : 'Vous jouerez à la prochaine partie.');
    const waitHost = () => (you.isHost ? null : h('p', { class: 'waiting' }, `En attente de ${host?.name ?? 'l’hôte'}.`));
    // wrap(contenu, boutons)
    const wrap = (content, buttons) =>
      C.screen(`${game.phase}-${game.questionNumber}-${Boolean(game.candidates)}`,
        C.gamebar(game.questionNumber ? `Question ${game.questionNumber}` : '', () => update({ menu: true, open: false })),
        status,
        C.stage(content, gmPanel(game)),
        C.actions(C.errorLine(ui.error), buttons));

    if (game.phase === 'writing') {
      return game.isGM
        ? wrap([
            h('h1', {}, 'À vous d’écrire'),
            C.questionForm(ui, (questions) => act({ type: 'write', ...questions }))])
        : wrap([
            h('h1', { class: 'huge' }, 'Patience'),
            h('p', { class: 'lead' }, `${game.gm.name} écrit les questions.`)]);
    }

    // Choisir quelqu'un, valider, puis attendre les autres : même écran pour pointer et voter.
    const choose = ({ options, mine, done, verb, sentLabel, onSend, force }) => {
      const picked = ui.target ?? mine;
      const target = options.find((p) => p.id === picked);
      const sent = Boolean(mine) && picked === mine;
      return {
        list: active
          ? C.playerPicker(options, picked ? [picked] : [], (id) => update({ target: id }), { youId: you.id })
          : null,
        buttons: h('div', { class: 'pending' },
          active && !sent
            ? C.button(target ? `${verb} ${target.name}` : 'Choisissez une personne', () => onSend(target.id), { disabled: !target })
            : [sent ? h('p', { class: 'sent' }, `${sentLabel} ${target?.name}.`) : null, waitingFor(alive, done)],
          you.isHost && done.length && (!active || sent) ? force : null),
      };
    };

    if (game.phase === 'designation') {
      const { list, buttons } = choose({
        options: alive,
        mine: game.myDesignation,
        done: game.designated,
        verb: 'Pointer',
        sentLabel: 'Vous pointez',
        onSend: (targetId) => act({ type: 'designate', targetId }),
        force: C.confirmButton(ui, 'reveal', 'Révéler sans attendre', 'Confirmer la révélation', () => act({ type: 'reveal' }), render),
      });
      return wrap([
        active ? C.secretCard(game.myQuestion, ui.open, toggle) : h('h1', { class: 'huge' }, 'Ils se désignent'),
        list], buttons);
    }

    if (game.phase === 'debate') {
      return C.withEffect(wrap([
        h('h1', {}, 'Justifiez-vous'),
        chrono(game.debateEndsAt, game.debateSeconds),
        C.pointingList(game.players, game.designations),
        question(),
      ], you.isHost ? C.button('Passer au vote', () => act({ type: 'startVote' })) : null), 'point');
    }

    if (game.phase === 'vote') {
      const revote = Boolean(game.candidates);
      const { list, buttons } = choose({
        options: alive.filter((p) => p.id !== you.id && (!revote || game.candidates.includes(p.id))),
        mine: game.myVote,
        done: game.voted,
        verb: 'Voter contre',
        sentLabel: 'Vous votez contre',
        onSend: (targetId) => act({ type: 'vote', targetId }),
        force: C.confirmButton(ui, 'count', 'Dépouiller sans attendre', 'Confirmer le dépouillement', () => act({ type: 'count' }), render),
      });
      return C.withEffect(wrap([
        h('h1', {}, revote ? 'Égalité, on revote' : active ? 'Qui est l’undercover ?' : 'Ils votent'),
        list,
        question(),
      ], buttons), game.timedOut ? 'timeout' : null);
    }

    if (game.phase === 'result') {
      return wrap([C.resultSummary(game.players, game.lastResult), question()],
        you.isHost
          ? [C.button('Nouvelle question', () => act({ type: 'next', sameQuestion: false })),
             C.button('Garder la même question', () => act({ type: 'next', sameQuestion: true }), { kind: 'secondary' })]
          : waitHost());
    }

    return C.withEffect(wrap(C.endSummary(game),
      you.isHost ? C.button('Nouvelle partie', () => act({ type: 'lobby' })) : waitHost()), C.winEffect(game.winner));
  }

  return {
    open,
    view: () => {
      const body = !state ? entry() : state.game ? play() : lobby();
      if (state && !online) {
        body.prepend(h('p', { class: 'offline', role: 'status', 'data-key': 'offline' }, 'Reconnexion en cours…'));
      }
      return body;
    },
  };
}
