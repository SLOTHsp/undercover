// Mode un seul téléphone : tout se passe dans le navigateur, même hors ligne.

import { h, store } from './dom.js';
import * as G from '../shared/game.js';
import * as C from './components.js';
import { countdown } from './effects.js';
import { chrono } from './timer.js';

const KEY = 'uc.solo';

const fresh = () => ({
  names: [],
  settings: G.defaultSettings(),
  gmId: null,
  usedFamilies: [],
  game: null,
  readers: [], // joueurs qui doivent encore lire la question
});

export function createSolo({ render, goHome }) {
  let data = { ...fresh(), ...store.get(KEY) };
  data.settings = G.cleanSettings(data.settings);
  let ui = {};
  const save = () => store.set(KEY, data);
  let deadline = null;

  // À la fin du temps de parole, on passe au vote, même depuis un autre écran.
  const watchClock = () => {
    clearTimeout(deadline);
    if (data.game?.phase !== 'debate' || !data.debateEndsAt) return;
    deadline = setTimeout(() => {
      if (data.game?.phase === 'debate') run(() => G.expireDebate(data.game));
    }, Math.max(0, data.debateEndsAt - Date.now()));
  };

  // Toute action passe ici : erreurs affichées, partie sauvegardée.
  const run = (action) => {
    try {
      const before = data.game?.questionNumber;
      const debateBefore = data.game?.phase === 'debate' ? data.game.debateRound : null;
      action();
      if (data.game) {
        data.usedFamilies = [...data.game.usedFamilies];
        // Nouvelle question : chacun doit la lire à son tour.
        if (data.game.questionNumber !== before) data.readers = G.alivePlayers(data.game).map((p) => p.id);
        // Nouvelles justifications : le chrono repart.
        const { phase, debateRound, settings } = data.game;
        if (phase === 'debate' && debateRound !== debateBefore) {
          data.debateEndsAt = settings.debateSeconds ? Date.now() + settings.debateSeconds * 1000 : null;
        }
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

  function setup() {
    const addName = (event) => {
      event.preventDefault();
      const input = event.target.elements.name;
      const name = G.cleanName(input.value);
      if (!name) return;
      if (data.names.some((p) => G.sameName(p.name, name))) return update({ error: 'Ce prénom est déjà dans la liste.' });
      if (data.names.length >= G.MAX_PLAYERS + 1) return update({ error: 'La liste est complète.' });
      data.names.push({ id: `p${Date.now().toString(36)}${data.names.length}`, name });
      input.value = '';
      ui.error = null;
      save();
      render();
      input.focus();
    };
    const custom = data.settings.source === 'custom';
    const gm = custom ? data.names.find((p) => p.id === data.gmId) : null;
    const players = data.names.filter((p) => p.id !== gm?.id);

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
              p.id === gm?.id ? h('span', { class: 'tag' }, 'maître du jeu') : null,
              h('button', {
                type: 'button', class: 'link', 'aria-label': `Retirer ${p.name}`,
                onclick: () => {
                  data.names = data.names.filter((x) => x.id !== p.id);
                  save();
                  update({ error: null });
                },
              }, 'Retirer'))))
        : h('p', { class: 'muted' }, `Ajoutez au moins ${G.MIN_PLAYERS} joueurs.`),
      C.settingsPanel({
        settings: data.settings,
        playerCount: players.length,
        onChange: (settings) => {
          data.settings = settings;
          save();
          update({ error: null });
        },
        gmOptions: data.names,
        gmId: data.gmId,
        onGm: (id) => {
          data.gmId = id;
          save();
          update({ error: null });
        },
      }),
      C.errorLine(ui.error),
      C.button('Commencer la partie', () => run(() => {
        data.game = G.createGame({ players, settings: data.settings, gm, usedFamilies: data.usedFamilies });
      })));
  }

  // Écran intermédiaire avant tout ce qui est secret.
  const handOver = (key, name, label, onReady, extra) =>
    C.screen(key,
      C.topbar('Accueil', goHome),
      h('div', { class: 'center' },
        h('p', { class: 'phone', 'aria-hidden': 'true' }, '📱'),
        h('p', { class: 'lead' }, 'Passez le téléphone à'),
        h('p', { class: 'huge' }, name),
        C.button(label, onReady),
        extra));

  function writing(game) {
    if (!ui.ready) return handOver('gm-pass', game.gm.name, `Je suis ${game.gm.name}`, () => update({ ready: true }));
    return C.screen('gm-write',
      C.topbar('Accueil', goHome),
      h('h1', {}, 'À vous d’écrire'),
      h('p', { class: 'muted' }, 'Changez un seul détail pour semer le doute.'),
      C.questionForm(ui, (questions) => run(() => G.writeQuestions(game, questions)), ui.error));
  }

  // En mode sur mesure, le maître du jeu découvre qui est l’undercover.
  function gmBrief(game) {
    const names = game.players.filter((p) => p.undercover).map((p) => p.name).join(' et ');
    return C.screen('gm-brief',
      C.topbar('Accueil', goHome),
      h('div', { class: 'center' },
        h('p', { class: 'lead' }, `${game.gm.name}, gardez le secret. L’undercover est`),
        h('p', { class: 'huge accent' }, names),
        C.button('Cacher et distribuer les questions', () => {
          data.briefed = game.questionNumber;
          save();
          render();
        })));
  }

  function reading(game) {
    const player = G.findPlayer(game, data.readers[0]);
    const key = `read-${game.questionNumber}-${player.id}`;
    if (ui.reading !== player.id) {
      return handOver(`pass-${key}`, player.name, `Je suis ${player.name}`, () => update({ reading: player.id, open: false }));
    }
    return C.screen(key,
      C.topbar('Accueil', goHome),
      h('h1', {}, player.name),
      h('p', { class: 'muted' }, 'Lisez à l’abri des regards.'),
      C.secretCard(G.questionFor(game, player.id), ui.open, () => update({ open: !ui.open, seen: true })),
      C.button(data.readers.length > 1 ? 'Cacher et passer au suivant' : 'Cacher et commencer', () => {
        data.readers.shift();
        ui = {};
        save();
        render();
      }, { disabled: !ui.seen }));
  }

  // Revoir sa question sans que les autres la voient.
  function peek(game) {
    const close = () => update({ peek: null, open: false });
    if (ui.peek === true) {
      return C.screen('peek-pick',
        C.topbar('Retour', close),
        h('h1', {}, 'Qui veut revoir sa question ?'),
        C.playerPicker(G.alivePlayers(game), [], (id) => update({ peek: id, ready: false })));
    }
    const player = G.findPlayer(game, ui.peek);
    if (!ui.ready) {
      return handOver('peek-pass', player.name, `Je suis ${player.name}`, () => update({ ready: true, open: false }),
        C.button('Annuler', close, { kind: 'quiet' }));
    }
    return C.screen('peek-read',
      h('h1', {}, player.name),
      C.secretCard(G.questionFor(game, player.id), ui.open, () => update({ open: !ui.open })),
      C.button('Terminé', () => update({ peek: null, ready: false, open: false })));
  }

  const abandon = () => C.confirmButton(ui, 'abandon', 'Arrêter la partie', 'Confirmer l’arrêt', quitGame, render);
  const peekButton = () => C.button('Revoir ma question', () => update({ peek: true }), { kind: 'secondary' });

  function inGame(game) {
    if (game.phase === 'writing') return writing(game);
    if (ui.peek) return peek(game);

    if (game.phase === 'designation') {
      if (data.readers.length) {
        if (game.gm && data.briefed !== game.questionNumber) return gmBrief(game);
        return reading(game);
      }
      return C.screen('point',
        C.topbar('Accueil', goHome, `Question ${game.questionNumber}`),
        h('h1', {}, 'Pointez du doigt'),
        h('p', { class: 'lead' }, 'À la fin du décompte, chacun désigne la personne qui répond le mieux à sa question. Vous pouvez vous désigner vous-même.'),
        h('p', { class: 'big-finger', 'aria-hidden': 'true' }, '👉'),
        C.button('Lancer le décompte', countdown),
        C.button('C’est fait, on se justifie', () => run(() => G.closeDesignation(game)), { kind: 'secondary' }),
        peekButton(),
        abandon());
    }
    if (game.phase === 'debate') {
      return C.screen('debate',
        C.topbar('Accueil', goHome, `Question ${game.questionNumber}`),
        h('h1', {}, 'Justifiez-vous'),
        chrono(data.debateEndsAt, game.settings.debateSeconds),
        h('p', { class: 'lead' }, 'Chacun son tour, expliquez pourquoi vous avez désigné cette personne.'),
        h('p', {}, 'Premier à parler'),
        h('p', { class: 'huge bounce' }, C.starterName(game.players, game.questionNumber)),
        h('p', { class: 'muted' }, 'Ensuite, trouvez qui n’avait pas la même question.'),
        C.button('Passer au vote', () => run(() => G.startVote(game))),
        peekButton(),
        abandon());
    }
    if (game.phase === 'vote') {
      const revote = Boolean(game.candidates);
      const options = G.alivePlayers(game).filter((p) => !revote || game.candidates.includes(p.id));
      const selected = ui.selected ?? [];
      const toggle = (id) => update({
        error: null,
        selected: !ui.tie ? [id] : selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id],
      });
      const chosen = options.find((p) => p.id === selected[0]);
      return C.withEffect(C.screen(`vote-${revote}-${Boolean(ui.tie)}`,
        C.topbar('Accueil', goHome, `Question ${game.questionNumber}`),
        h('h1', {}, ui.tie ? 'Qui est à égalité ?' : revote ? 'Revote' : 'Votez'),
        h('p', { class: 'lead' },
          ui.tie ? 'Touchez toutes les personnes ex æquo.'
          : revote ? 'Revotez à voix haute entre les ex æquo, puis indiquez le résultat.'
          : 'Votez à voix haute, puis indiquez la personne désignée.'),
        C.playerPicker(options, selected, toggle),
        C.errorLine(ui.error),
        ui.tie
          ? [C.button('Lancer le revote', () => run(() => G.declareTie(game, selected)), { disabled: selected.length < 2 }),
             C.button('Pas d’égalité', () => update({ tie: false, selected: [] }), { kind: 'secondary' })]
          : [C.button(chosen ? `Éliminer ${chosen.name}` : 'Choisissez une personne', () => run(() => G.eliminate(game, chosen.id)), { disabled: !chosen }),
             C.button(revote ? 'Encore une égalité' : 'Égalité', () => {
               if (revote) run(() => G.declareTie(game, game.candidates));
               else update({ tie: true, selected: [], quiet: true });
             }, { kind: 'secondary' })],
        abandon()), game.timedOut && !ui.quiet ? 'timeout' : null);
    }
    if (game.phase === 'result') {
      return C.screen(`result-${game.questionNumber}-${G.alivePlayers(game).length}`,
        C.topbar('Accueil', goHome, `Question ${game.questionNumber}`),
        C.resultSummary(game.players, game.lastResult),
        C.button('Nouvelle question', () => run(() => G.nextTurn(game, false))),
        C.button('Garder la même question', () => run(() => G.nextTurn(game, true)), { kind: 'secondary' }),
        abandon());
    }
    return C.withEffect(C.screen('end',
      C.topbar('Accueil', goHome),
      C.endSummary(game),
      C.button('Rejouer avec les mêmes joueurs', () => run(() => {
        data.briefed = null;
        data.game = G.createGame({
          players: game.players.map(({ id, name }) => ({ id, name })),
          settings: game.settings,
          gm: game.gm,
          usedFamilies: data.usedFamilies,
        });
        data.readers = data.game.question ? data.game.players.map((p) => p.id) : [];
      })),
      C.button('Changer les joueurs ou les réglages', quitGame, { kind: 'secondary' })),
    C.winEffect(game.winner));
  }

  watchClock(); // reprise après un rechargement de la page

  // Un nouveau départ remet le suivi du maître du jeu à zéro.
  return {
    view: () => {
      if (!data.game) {
        data.briefed = null;
        return setup();
      }
      return inGame(data.game);
    },
    // En revenant sur l’écran, rien de secret ne doit rester affiché.
    hide: () => {
      ui = {};
    },
  };
}
