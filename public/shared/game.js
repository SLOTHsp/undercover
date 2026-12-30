// Règles du jeu, partagées entre le serveur (plusieurs téléphones)
// et le navigateur (un seul téléphone). Aucune dépendance.

import { FAMILIES } from './questions.js';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
export const MIN_PLAYERS_TWO_UNDERCOVERS = 6;
export const LEVELS = [
  { id: 'soft', label: 'Soft' },
  { id: 'trash', label: 'Trash' },
  { id: 'adulte', label: '+18' },
];
export const NAME_MAX = 16;
export const QUESTION_MAX = 240;
// Durée du chrono des justifications, en secondes (0 : pas de chrono).
export const DEBATE_TIME = { max: 300, step: 15, initial: 120 };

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
  const time = raw?.debateSeconds;
  if (Number.isInteger(time) && time >= 0 && time <= DEBATE_TIME.max && time % DEBATE_TIME.step === 0) {
    next.debateSeconds = time;
  }
  return next;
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

function resetRound(game) {
  game.designations = {};
  game.votes = {};
  game.candidates = null;
  game.lastResult = null;
}

function installQuestion(game, question) {
  game.question = question;
  game.history.push({ common: question.common, trap: question.trap });
  game.questionNumber += 1;
  game.phase = 'designation';
}

/**
 * @param players  [{id, name}] : les joueurs (le maître du jeu n’en fait pas partie)
 * @param gm       {id, name} obligatoire pour les questions sur mesure
 */
export function createGame({ players, settings, gm = null, usedFamilies = [] }, rng = Math.random) {
  const clean = cleanSettings(settings);
  if (players.length < MIN_PLAYERS) fail(`Il faut au moins ${MIN_PLAYERS} joueurs.`);
  if (players.length > MAX_PLAYERS) fail(`${MAX_PLAYERS} joueurs maximum.`);
  if (clean.undercovers === 2 && players.length < MIN_PLAYERS_TWO_UNDERCOVERS) {
    fail(`Deux undercovers : il faut au moins ${MIN_PLAYERS_TWO_UNDERCOVERS} joueurs.`);
  }
  if (clean.source === 'custom') {
    if (!gm) fail('Choisissez un maître du jeu.');
    if (players.some((p) => p.id === gm.id)) fail('Le maître du jeu ne peut pas jouer.');
  }

  const ids = players.map((p) => p.id);
  const undercoverIds = new Set();
  while (undercoverIds.size < clean.undercovers) undercoverIds.add(pick(rng, ids));

  const game = {
    settings: clean,
    players: players.map((p) => ({
      id: p.id,
      name: p.name,
      alive: true,
      undercover: undercoverIds.has(p.id),
    })),
    gm: clean.source === 'custom' ? { id: gm.id, name: gm.name } : null,
    usedFamilies: [...usedFamilies],
    question: null,
    questionNumber: 0,
    debateRound: 0, // augmente à chaque série de justifications : le chrono repart
    timedOut: false, // le vote a commencé parce que le temps était écoulé
    history: [],
    phase: 'writing',
    winner: null,
  };
  resetRound(game);
  if (clean.source === 'catalogue') installQuestion(game, drawQuestion(game, rng));
  return game;
}

export const alivePlayers = (game) => game.players.filter((p) => p.alive);
export const findPlayer = (game, id) => game.players.find((p) => p.id === id);

function requirePhase(game, phase) {
  if (game.phase !== phase) fail('Cette action n’est plus possible à ce stade.');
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

export function questionFor(game, playerId) {
  const player = findPlayer(game, playerId);
  if (!player || !game.question) return null;
  return player.undercover ? game.question.trap : game.question.common;
}

// Désigner quelqu’un, soi-même compris.
export function designate(game, voterId, targetId) {
  requirePhase(game, 'designation');
  requireAlive(game, voterId);
  requireAlive(game, targetId);
  game.designations[voterId] = targetId;
}

export const everyoneDesignated = (game) =>
  alivePlayers(game).every((p) => game.designations[p.id]);

export function closeDesignation(game) {
  requirePhase(game, 'designation');
  game.debateRound += 1;
  game.phase = 'debate';
}

export function startVote(game) {
  requirePhase(game, 'debate');
  game.votes = {};
  game.candidates = null;
  game.lastResult = null;
  game.timedOut = false;
  game.phase = 'vote';
}

// Temps de parole écoulé : on passe au vote.
export function expireDebate(game) {
  startVote(game);
  game.timedOut = true;
}

export function castVote(game, voterId, targetId) {
  requirePhase(game, 'vote');
  requireAlive(game, voterId);
  requireAlive(game, targetId);
  if (voterId === targetId) fail('On ne peut pas voter contre soi-même.');
  if (game.candidates && !game.candidates.includes(targetId)) {
    fail('Le revote porte uniquement sur les ex æquo.');
  }
  game.votes[voterId] = targetId;
}

export const everyoneVoted = (game) => alivePlayers(game).every((p) => game.votes[p.id]);

// Dépouille les votes saisis dans l’application.
export function closeVote(game) {
  requirePhase(game, 'vote');
  const tally = {};
  for (const target of Object.values(game.votes)) tally[target] = (tally[target] || 0) + 1;
  const counts = Object.values(tally);
  if (!counts.length) fail('Personne n’a encore voté.');
  const max = Math.max(...counts);
  const top = Object.keys(tally).filter((id) => tally[id] === max);
  const votes = { ...game.votes };
  if (top.length === 1) eliminate(game, top[0], votes);
  else declareTie(game, top, votes);
}

// Égalité : un revote entre les ex æquo, puis personne n’est éliminé.
export function declareTie(game, ids, votes = {}) {
  requirePhase(game, 'vote');
  if (game.candidates) {
    game.lastResult = { eliminatedId: null, wasUndercover: false, votes };
    game.phase = 'result';
    return;
  }
  const unique = [...new Set(ids)];
  if (unique.length < 2) fail('Une égalité concerne au moins deux joueurs.');
  unique.forEach((id) => requireAlive(game, id));
  game.candidates = unique;
  game.timedOut = false;
  game.votes = {};
  game.lastResult = { tie: unique, votes };
}

function winnerOf(game) {
  const alive = alivePlayers(game);
  const hidden = alive.filter((p) => p.undercover).length;
  if (!hidden) return 'joueurs';
  if (alive.length <= 2) return 'undercover';
  return null;
}

export function eliminate(game, targetId, votes = {}) {
  requirePhase(game, 'vote');
  const target = requireAlive(game, targetId);
  if (game.candidates && !game.candidates.includes(targetId)) {
    fail('Le revote porte uniquement sur les ex æquo.');
  }
  target.alive = false;
  game.lastResult = { eliminatedId: targetId, wasUndercover: target.undercover, votes };
  game.winner = winnerOf(game);
  game.phase = game.winner ? 'end' : 'result';
}

// Après un vote : même question ou nouvelle question. L’undercover ne change pas.
// Sur mesure, les questions écrites au départ servent toute la partie.
export function nextTurn(game, sameQuestion, rng = Math.random) {
  requirePhase(game, 'result');
  if (!sameQuestion && game.settings.source === 'custom') {
    fail('Sur mesure, on garde les mêmes questions toute la partie.');
  }
  resetRound(game);
  if (sameQuestion) game.phase = 'designation';
  else installQuestion(game, drawQuestion(game, rng));
}

// Un joueur quitte la partie en cours.
export function removePlayer(game, id) {
  if (game.phase === 'end') fail('La partie est terminée.');
  const player = requireAlive(game, id);
  player.alive = false;
  delete game.designations[id];
  delete game.votes[id];
  for (const map of [game.designations, game.votes]) {
    for (const [voter, target] of Object.entries(map)) if (target === id) delete map[voter];
  }
  if (game.candidates) {
    game.candidates = game.candidates.filter((c) => c !== id);
    if (game.candidates.length < 2) game.candidates = null;
  }
  game.winner = winnerOf(game);
  if (game.winner) game.phase = 'end';
}
