// Mode un seul téléphone : tout se passe dans le navigateur, même hors ligne.

import { h, store } from './dom.js';
import * as G from '../shared/game.js';
import * as C from './components.js';
import { playEffect, prepareSound } from './effects.js';
import { chrono } from './timer.js';

const KEY = 'uc.solo';

// La personne qui tient le téléphone écrit les questions sur mesure.
const WRITER = { id: 'writer', name: '' };

const fresh = () => ({
  names: [],
  settings: G.defaultSettings(),
  usedFamilies: [],
  game: null,
  readers: [], // joueurs qui doivent encore lire la question
});

export function createSolo({ render, goHome }) {
  let data = { ...fresh(), ...store.get(KEY) };
  data.settings = G.cleanSettings(data.settings);
  if (data.game?.version !== G.GAME_VERSION) data.game = null;
  let ui = {};
  const save = () => store.set(KEY, data);
  let deadline = null;

  // À la fin du chrono, on passe au vote, même depuis un autre écran.
  const watchClock = () => {
    clearTimeout(deadline);
    const endsAt = data.game?.clockEndsAt;
    if (!endsAt) return;
    deadline = setTimeout(() => {
      if (data.game?.clockEndsAt !== endsAt) return;
      run(() => G.expireClock(data.game));
      playEffect('timeout-host');
    }, Math.max(0, endsAt - Date.now()));
  };

  // Toute action passe ici : erreurs affichées, partie sauvegardée.
  const run = (action) => {
    try {
      const before = data.game?.questionNumber ?? 0;
      action();
      if (data.game) {
        data.usedFamilies = [...data.game.usedFamilies];
        // Nouvelle question : chacun doit la lire à son tour.
        if (data.game.questionNumber > before) data.readers = G.alivePlayers(data.game).map((p) => p.id);
      }
      ui = {};
      save();
      watchClock();
    } catch (error) {
      if (!(error instanceof G.GameError)) throw error;
      ui.error = error.message;
    }
    render();
  };
  const update = (changes) => {
    Object.assign(ui, changes);
    render();
  };

  const quitGame = () => run(() => {
    data.game = null;
    data.readers = [];
  });

  const newGame = (players, settings) => run(() => {
    data.game = null; // les numéros de question repartent de zéro
    data.briefed = false;
    data.game = G.createGame({
      players, settings, gm: settings.source === 'custom' ? WRITER : null, usedFamilies: data.usedFamilies,
    });
    data.readers = data.game.question ? players.map((p) => p.id) : [];
  });

  function setup() {
    const addName = (event) => {
      event.preventDefault();
      const input = event.target.elements.name;
      const name = G.cleanName(input.value);
      if (!name) return;
      if (data.names.some((p) => G.sameName(p.name, name))) return update({ error: 'Ce prénom est déjà dans la liste.' });
      if (data.names.length >= G.MAX_PLAYERS) return update({ error: 'La liste est complète.' });
      data.names.push({ id: `p${Date.now().toString(36)}${data.names.length}`, name });
      input.value = '';
      ui.error = null;
      save();
      render();
      input.focus();
    };
    const problem = G.startProblem(data.settings, data.names.length);

    return C.screen('solo-setup',
      C.topbar('Accueil', goHome),
      h('h1', {}, 'Un seul téléphone'),
      h('form', { class: 'inline-form', onsubmit: addName },
        h('input', { name: 'name', maxlength: G.NAME_MAX, placeholder: 'Prénom', 'aria-label': 'Prénom d’un joueur', autocomplete: 'off', enterkeyhint: 'done' }),
        h('button', { type: 'submit', class: 'btn btn-secondary' }, 'Ajouter')),
      data.names.length
        ? h('ul', { class: 'roster' }, data.names.map((p) =>
            h('li', {},
              h('span', {}, p.name),
              h('button', {
                type: 'button', class: 'remove', 'aria-label': `Retirer ${p.name}`,
                onclick: () => {
                  data.names = data.names.filter((x) => x.id !== p.id);
                  save();
                  update({ error: null });
                },
              }, '×'))))
        : null,
      C.settingsPanel({
        settings: data.settings,
        playerCount: data.names.length,
        onChange: (settings) => {
          data.settings = settings;
          save();
          update({ error: null });
        },
      }),
      C.actions(
        C.errorLine(ui.error),
        C.button(problem ?? 'Commencer la partie', () => newGame(data.names, data.settings), { disabled: Boolean(problem) })));
  }

  const openMenu = () => update({ menu: true, open: false });
  const bar = (game) => C.gamebar(game.questionNumber ? `Question ${game.questionNumber}` : '', openMenu);

  function menu() {
    return C.screen('menu',
      C.topbar('Retour', () => update({ menu: false })),
      C.stage(
        C.button('Revenir à l’accueil', goHome, { kind: 'secondary' }),
        C.confirmButton(ui, 'abandon', 'Arrêter la partie', 'Confirmer l’arrêt', quitGame, render, 'secondary')));
  }

  // Écran intermédiaire avant tout ce qui est secret.
  const handOver = (key, name, label, onReady, top, extra) =>
    C.screen(key,
      top,
      C.stage(
        h('p', { class: 'muted' }, 'Passez le téléphone à'),
        h('h1', { class: 'huge' }, name)),
      C.actions(C.button(label, onReady), extra));

  const writing = (game) =>
    C.screen('write',
      bar(game),
      h('h1', {}, 'À vous d’écrire'),
      C.questionForm(ui, (questions) => run(() => G.writeQuestions(game, questions)), ui.error));

  // Sur mesure, la personne qui a écrit découvre les rôles avant de distribuer.
  function brief(game) {
    const names = (role) => game.players.filter((p) => p.role === role).map((p) => p.name).join(' et ');
    return C.screen('brief',
      bar(game),
      C.stage(
        h('p', { class: 'muted' }, game.settings.undercovers > 1 ? 'Les undercovers sont' : 'L’undercover est'),
        h('h1', { class: 'huge accent' }, names('undercover')),
        game.settings.white ? h('p', {}, `Mister White : ${names('white')}`) : null),
      C.actions(C.button('Cacher et distribuer les questions', () => {
        data.briefed = true;
        save();
        render();
      })));
  }

  function reading(game) {
    const player = G.findPlayer(game, data.readers[0]);
    const key = `read-${game.questionNumber}-${player.id}`;
    if (ui.reading !== player.id) {
      return handOver(`pass-${key}`, player.name, `Je suis ${player.name}`,
        () => update({ reading: player.id, open: false }), bar(game));
    }
    return C.screen(key,
      bar(game),
      C.stage(
        h('h1', {}, player.name),
        C.secretCard(G.cardFor(game, player.id), ui.open, () => update({ open: !ui.open, seen: true }))),
      C.actions(C.button(data.readers.length > 1 ? 'Cacher et passer au suivant' : 'Cacher et commencer', () => {
        data.readers.shift();
        ui = {};
        save();
        render();
      }, { disabled: !ui.seen })));
  }

  // Revoir sa question sans que les autres la voient.
  function peek(game) {
    const close = () => update({ peek: null, ready: false, open: false });
    if (ui.peek === true) {
      return C.screen('peek-pick',
        C.topbar('Retour', close),
        C.stage(
          h('h1', {}, 'Qui veut revoir sa question ?'),
          C.playerPicker(G.alivePlayers(game), [], (id) => update({ peek: id, ready: false }))));
    }
    const player = G.findPlayer(game, ui.peek);
    if (!ui.ready) {
      return handOver('peek-pass', player.name, `Je suis ${player.name}`,
        () => update({ ready: true, open: false }), C.topbar('Retour', close));
    }
    return C.screen('peek-read',
      C.topbar('Retour', close),
      C.stage(
        h('h1', {}, player.name),
        C.secretCard(G.cardFor(game, player.id), ui.open, () => update({ open: !ui.open }))),
      C.actions(C.button('Terminé', close)));
  }

  const peekButton = () => C.button('Revoir une question', () => update({ peek: true }), { kind: 'quiet' });

  function inGame(game) {
    if (ui.menu) return menu();
    if (game.phase === 'writing') return writing(game);
    if (ui.peek) return peek(game);

    if (game.phase === 'round') {
      if (data.readers.length) return game.gm && !data.briefed ? brief(game) : reading(game);
      const running = Boolean(game.clockEndsAt);
      return C.screen(`round-${game.turn}`,
        bar(game),
        C.stage(
          h('h1', { class: 'huge' }, running ? 'Justifiez-vous' : 'Désignez quelqu’un'),
          h('div', { class: 'clock' }, chrono(game.clockEndsAt, game.settings.debateSeconds))),
        C.actions(
          running ? null : C.button('Lancer le chrono', () => {
            prepareSound();
            run(() => G.startClock(game));
          }),
          C.button('Passer au vote', () => run(() => G.startVote(game)), { kind: running ? 'primary' : 'secondary' }),
          peekButton()));
    }
    if (game.phase === 'vote') {
      const alive = G.alivePlayers(game);
      const chosen = alive.find((p) => p.id === ui.selected);
      return C.screen(`vote-${game.turn}`,
        bar(game),
        C.stage(
          h('h1', {}, 'Qui sort ?'),
          C.playerPicker(alive, chosen ? [chosen.id] : [], (id) => update({ selected: id }))),
        C.actions(C.eliminationButtons(ui, render, chosen, (id) => run(() => G.eliminate(game, id)))));
    }
    if (game.phase === 'guess') {
      return C.screen('guess',
        bar(game),
        C.stage(C.guessSummary(game)),
        C.actions(C.guessButtons(ui, render, (found) => run(() => G.judgeGuess(game, found)))));
    }
    if (game.phase === 'result') {
      return C.screen(`result-${game.turn}`,
        bar(game),
        C.stage(C.resultSummary({ ...game, remaining: G.remaining(game), votesLeft: G.votesLeft(game) })),
        C.actions(C.nextTurnButtons(game.settings.source, (same) => run(() => G.nextTurn(game, same)))));
    }
    return C.withEffect(C.screen('end',
      C.topbar('Accueil', goHome),
      C.stage(C.endSummary(game)),
      C.actions(
        C.button('Rejouer', () => newGame(game.players.map(({ id, name }) => ({ id, name })), game.settings)),
        C.button('Changer les joueurs ou les réglages', quitGame, { kind: 'quiet' }))),
    C.winEffect(game.winner));
  }

  watchClock(); // reprise après un rechargement de la page

  return {
    view: () => (data.game ? inGame(data.game) : setup()),
    // En revenant sur l’écran, rien de secret ne doit rester affiché.
    hide: () => {
      ui = {};
    },
  };
}
