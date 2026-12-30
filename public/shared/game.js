// Règles du jeu, partagées entre le serveur (plusieurs téléphones)
// et le navigateur (un seul téléphone). Aucune dépendance.

import { FAMILIES } from './questions.js';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
export const MIN_PLAYERS_TWO_UNDERCOVERS = 6;
export const MIN_PLAYERS_WHITE = 5;
export const MIN_PLAYERS_WHITE_TWO_UNDERCOVERS = 7;
export const GAME_VERSION = 2; // les parties enregistrées par une version plus ancienne sont ignorées
export const LEVELS = [
  { id: 'soft', label: 'Soft' },
  { id: 'trash', label: 'Trash' },
  { id: 'adulte', label: '+18' },
];
export const NAME_MAX = 16;
export const QUESTION_MAX = 240;
// Durée du chrono du débat, en secondes. L’hôte le lance, ou non, à chaque tour.
export const DEBATE_TIME = { min: 15, max: 300, step: 15, initial: 120 };

export function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (!minutes) return `${rest} s`;
  return rest ? `${minutes} min ${String(rest).padStart(2, '0')}` : `${minutes} min`;
}

export class GameError extends Error {}

const fail = (message) => {
  throw new GameError(message);
};

const randomInt = (rng, n) => Math.floor(rng() * n);
const pick = (rng, list) => list[randomInt(rng, list.length)];

export function cleanName(raw) {
  return String(raw ?? '').replace(/[\u0000-\u001f\u007f{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
}

export const sameName = (a, b) =>
  a.localeCompare(b, 'fr', { sensitivity: 'base' }) === 0;

export function cleanQuestion(raw) {
  return String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, QUESTION_MAX);
}

export function defaultSettings() {
  return {
    source: 'catalogue',
    levels: ['soft', 'trash', 'adulte'],
    undercovers: 1,
    white: false, // Mister White : un joueur sans question, qui le sait
    short: false, // partie courte : les infiltrés gagnent s’ils survivent à quelques votes
    debateSeconds: DEBATE_TIME.initial,
  };
}

export function cleanSettings(raw, previous = defaultSettings()) {
  const next = { ...previous };
  if (raw?.source === 'catalogue' || raw?.source === 'custom') next.source = raw.source;
  if (Array.isArray(raw?.levels)) {
    const levels = LEVELS.map((l) => l.id).filter((id) => raw.levels.includes(id));
    if (levels.length) next.levels = levels;
  }
  if (raw?.undercovers === 1 || raw?.undercovers === 2) next.undercovers = raw.undercovers;
  if (typeof raw?.white === 'boolean') next.white = raw.white;
  if (typeof raw?.short === 'boolean') next.short = raw.short;
  const time = raw?.debateSeconds;
  if (Number.isInteger(time) && time >= DEBATE_TIME.min && time <= DEBATE_TIME.max && time % DEBATE_TIME.step === 0) {
    next.debateSeconds = time;
  }
  return next;
}

export function minPlayers({ undercovers, white }) {
  if (white) return undercovers === 2 ? MIN_PLAYERS_WHITE_TWO_UNDERCOVERS : MIN_PLAYERS_WHITE;
  return undercovers === 2 ? MIN_PLAYERS_TWO_UNDERCOVERS : MIN_PLAYERS;
}

// Nombre de votes d’une partie courte : trois, plus un par infiltré supplémentaire.
export const shortVotes = ({ undercovers, white }) => 2 + undercovers + (white ? 1 : 0);

// Ce qui empêche de commencer, ou null.
export function startProblem(settings, count) {
  if (count > MAX_PLAYERS) return `${MAX_PLAYERS} joueurs maximum.`;
  const min = minPlayers(settings);
  if (count >= min) return null;
  const who = [settings.undercovers === 2 && 'deux undercovers', settings.white && 'Mister White'].filter(Boolean).join(' et ');
  return `Il faut au moins ${min} joueurs${who ? ` avec ${who}` : ''}.`;
}

// « de {joueur} » devient « d’Alice » devant une voyelle ou un H.
export function fillPlayer(text, name) {
  const elide = /^[aeiouyhàâäéèêëîïôöùûü]/i.test(name) && !/^y[aeiouéè]/i.test(name);
  return text
    .replace(/\b([Dd])e \{joueur\}/g, (_, d) => (elide ? `${d}’${name}` : `${d}e ${name}`))
    .replaceAll('{joueur}', name);
}

export function renderQuestion(family, i, j = 0) {
  const text = family.s.replace('{a}', family.a[i]);
  return family.b ? text.replace('{b}', family.b[j]) : text;
}

// Les paires de questions d’une famille qui ne diffèrent que par un seul élément.
export function pairsOf(family) {
  if (!family.b) {
    return family.a.flatMap((_, i) => family.a.slice(i + 1).map((__, k) => [[i], [i + k + 1]]));
  }
  return [
    [[0, 0], [0, 1]],
    [[1, 0], [1, 1]],
    [[0, 0], [1, 0]],
    [[0, 1], [1, 1]],
  ];
}

export function drawQuestion(game, rng = Math.random) {
  const allowed = FAMILIES.filter((f) => game.settings.levels.includes(f.l));
  let fresh = allowed.filter((f) => !game.usedFamilies.includes(f.id));
  if (!fresh.length) {
    const ids = new Set(allowed.map((f) => f.id));
    game.usedFamilies = game.usedFamilies.filter((id) => !ids.has(id));
    fresh = allowed;
  }
  // Autant de paires « un mot change » que de paires « même sujet, autre angle ».
  const kind = rng() < 0.5 ? 'mot' : 'angle';
  const ofKind = fresh.filter((f) => f.k === kind);
  const family = pick(rng, ofKind.length ? ofKind : fresh);
  game.usedFamilies.push(family.id);
  let [first, second] = pick(rng, pairsOf(family));
  if (rng() < 0.5) [first, second] = [second, first];
  const target = pick(rng, game.players).name;
  return {
    familyId: family.id,
    common: fillPlayer(renderQuestion(family, ...first), target),
    trap: fillPlayer(renderQuestion(family, ...second), target),
  };
}

function installQuestion(game, question) {
  game.question = question;
  game.history.push({ common: question.common, trap: question.trap });
  game.questionNumber += 1;
  game.readers = [];
  startRound(game);
}

function startRound(game) {
  game.phase = 'round';
  game.lastResult = null;
  game.timedOut = false;
  game.clockEndsAt = null;
}

/*
 * Déroulé : tout se dit à voix haute, l’appli ne garde que l’essentiel.
 *   writing  l’hôte écrit les questions (sur mesure seulement)
 *   round    chacun a sa question ; on se désigne puis on débat, avec ou sans chrono
 *   vote     l’hôte indique qui sort
 *   guess    Mister White est éliminé : il peut deviner la question
 *   result   le rôle de la personne sortie est annoncé
 *   end      les infiltrés et les questions sont révélés
 */

/**
 * @param players  [{id, name}] : les joueurs (qui écrit les questions n’en fait pas partie)
 * @param gm       {id, name} de la personne qui écrit, obligatoire sur mesure
 */
export function createGame({ players, settings, gm = null, usedFamilies = [] }, rng = Math.random) {
  const clean = cleanSettings(settings);
  const problem = startProblem(clean, players.length);
  if (problem) fail(problem);
  if (clean.source === 'custom') {
    if (!gm) fail('Il faut quelqu’un pour écrire les questions.');
    if (players.some((p) => p.id === gm.id)) fail('La personne qui écrit les questions ne joue pas.');
  }

  const drawn = [];
  while (drawn.length < clean.undercovers + (clean.white ? 1 : 0)) {
    const { id } = pick(rng, players);
    if (!drawn.includes(id)) drawn.push(id);
  }
  const whiteId = clean.white ? drawn.pop() : null;
  const roleOf = (id) => (id === whiteId ? 'white' : drawn.includes(id) ? 'undercover' : 'joueur');

  const game = {
    version: GAME_VERSION,
    settings: clean,
    players: players.map(({ id, name }) => ({ id, name, alive: true, role: roleOf(id) })),
    gm: clean.source === 'custom' ? { id: gm.id, name: gm.name } : null,
    usedFamilies: [...usedFamilies],
    question: null,
    questionNumber: 0,
    turn: 1, // augmente à chaque tour, même quand la question reste
    votes: 0, // votes terminés, pour les parties courtes
    readers: [], // joueurs qui ont ouvert leur question
    clockEndsAt: null, // fin du chrono, en millisecondes
    timedOut: false, // le vote a commencé parce que le temps était écoulé
    lastResult: null,
    history: [],
    phase: 'writing',
    winner: null,
  };
  if (clean.source === 'catalogue') installQuestion(game, drawQuestion(game, rng));
  return game;
}

export const alivePlayers = (game) => game.players.filter((p) => p.alive);
export const findPlayer = (game, id) => game.players.find((p) => p.id === id);
const hiddenPlayers = (game) => alivePlayers(game).filter((p) => p.role !== 'joueur');

function requirePhase(game, ...phases) {
  if (!phases.includes(game.phase)) fail('Cette action n’est plus possible à ce stade.');
}

function requireAlive(game, id) {
  const player = findPlayer(game, id);
  if (!player || !player.alive) fail('Ce joueur n’est plus dans la partie.');
  return player;
}

export function writeQuestions(game, { common, trap }) {
  requirePhase(game, 'writing');
  const a = cleanQuestion(common);
  const b = cleanQuestion(trap);
  if (!a || !b) fail('Écrivez les deux questions.');
  if (a.toLocaleLowerCase('fr') === b.toLocaleLowerCase('fr')) {
    fail('Les deux questions doivent être différentes.');
  }
  installQuestion(game, { familyId: null, common: a, trap: b });
}

// La carte d’un joueur : sa question, ou son rôle s’il est Mister White.
// Une personne éliminée garde la dernière question qu’elle a reçue.
export function cardFor(game, playerId) {
  const player = findPlayer(game, playerId);
  if (!player || !game.question) return null;
  if (player.role === 'white') return { white: true, question: null };
  const question = player.kept ?? game.question;
  return { white: false, question: player.role === 'undercover' ? question.trap : question.common };
}

export function markRead(game, playerId) {
  const player = findPlayer(game, playerId);
  if (player?.alive && game.question && !game.readers.includes(playerId)) game.readers.push(playerId);
}

export function startClock(game, now = Date.now(), secondMs = 1000) {
  requirePhase(game, 'round');
  if (game.clockEndsAt) return; // déjà lancé
  game.clockEndsAt = now + game.settings.debateSeconds * secondMs;
}

export function startVote(game) {
  requirePhase(game, 'round');
  game.phase = 'vote';
  game.clockEndsAt = null;
  game.timedOut = false;
}

// Temps écoulé : on passe au vote.
export function expireClock(game) {
  startVote(game);
  game.timedOut = true;
}

// Les infiltrés gagnent quand il ne reste qu’un joueur normal, ou, en partie
// courte, quand l’un d’eux a survécu à tous les votes.
function winnerOf(game) {
  const hidden = hiddenPlayers(game);
  if (!hidden.length) return 'joueurs';
  const outnumbered = alivePlayers(game).length - hidden.length <= 1;
  if (!outnumbered && !(game.settings.short && votesLeft(game) === 0)) return null;
  const roles = new Set(hidden.map((p) => p.role));
  return roles.size === 2 ? 'infiltres' : roles.has('white') ? 'white' : 'undercover';
}

export const votesLeft = (game) =>
  game.settings.short ? Math.max(0, shortVotes(game.settings) - game.votes) : null;

// Ce qu’il reste à trouver, annoncé après chaque vote.
export const remaining = (game) => ({
  undercovers: hiddenPlayers(game).filter((p) => p.role === 'undercover').length,
  white: hiddenPlayers(game).some((p) => p.role === 'white'),
});

function settle(game) {
  game.winner = winnerOf(game);
  game.phase = game.winner ? 'end' : 'result';
}

// L’hôte indique qui sort. Sans personne (égalité, hésitation), le tour compte quand même.
export function eliminate(game, targetId = null) {
  requirePhase(game, 'vote');
  if (targetId === null) {
    game.votes += 1;
    game.lastResult = { eliminatedId: null, role: null };
    settle(game);
    return;
  }
  const target = requireAlive(game, targetId);
  game.votes += 1;
  leaveTable(game, target);
  game.lastResult = { eliminatedId: target.id, role: target.role };
  if (target.role === 'white') game.phase = 'guess';
  else settle(game);
}

function leaveTable(game, player) {
  player.alive = false;
  player.kept = game.question;
}

// Mister White a proposé une question à voix haute : la table a jugé.
export function judgeGuess(game, found) {
  requirePhase(game, 'guess');
  if (!found) return settle(game);
  game.winner = 'white';
  game.phase = 'end';
}

// Après un vote : même question ou nouvelle question. Les rôles ne changent pas.
// Sur mesure, les questions écrites au départ servent toute la partie.
export function nextTurn(game, sameQuestion, rng = Math.random) {
  requirePhase(game, 'result');
  if (!sameQuestion && game.settings.source === 'custom') {
    fail('Sur mesure, on garde les mêmes questions toute la partie.');
  }
  game.turn += 1;
  if (sameQuestion) startRound(game);
  else installQuestion(game, drawQuestion(game, rng));
}

// Un joueur quitte la partie en cours.
export function removePlayer(game, id) {
  if (game.phase === 'end') fail('La partie est terminée.');
  const player = requireAlive(game, id);
  leaveTable(game, player);
  game.readers = game.readers.filter((reader) => reader !== id);
  const winner = winnerOf(game);
  // Pendant que Mister White devine, on attend sa réponse avant de conclure.
  if (!winner || game.phase === 'guess') return;
  game.winner = winner;
  game.phase = 'end';
  game.clockEndsAt = null;
}
