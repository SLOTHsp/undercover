// Gestion des parties à plusieurs téléphones (en mémoire).

import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import * as G from '../public/shared/game.js';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ';
export const CODE_LENGTH = 4;
export const ROOM_CAPACITY = 16;
const MAX_ROOMS = 500;

const fail = (message) => {
  throw new G.GameError(message);
};

export class Rooms {
  constructor() {
    this.map = new Map();
  }

  get(code) {
    return this.map.get(String(code ?? '').trim().toUpperCase());
  }

  create(rawName) {
    const name = G.cleanName(rawName) || fail('Écrivez votre prénom.');
    if (this.map.size >= MAX_ROOMS) fail('Trop de parties en cours. Réessayez plus tard.');
    let code;
    do {
      code = Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
    } while (this.map.has(code));
    const room = {
      code,
      players: [],
      hostId: null,
      settings: G.defaultSettings(),
      game: null,
      usedFamilies: [],
      notice: null,
      lastActivity: Date.now(),
    };
    const player = newPlayer(name);
    room.players.push(player);
    room.hostId = player.id;
    this.map.set(code, room);
    return { room, player };
  }

  join(code, rawName) {
    const room = this.get(code) || fail('Aucune partie avec ce code.');
    const name = G.cleanName(rawName) || fail('Écrivez votre prénom.');
    const existing = room.players.find((p) => G.sameName(p.name, name));
    if (existing) {
      // Reprendre une place : libre dans le salon, sur autorisation de l’hôte en partie.
      const canTakeOver = !existing.connections && (!room.game || existing.freed);
      if (!canTakeOver) {
        fail(
          existing.connections
            ? 'Ce prénom est déjà pris dans cette partie.'
            : 'Ce prénom est déjà dans la partie. Si c’est vous, demandez à l’hôte de libérer votre place.',
        );
      }
      existing.token = newToken();
      existing.freed = false;
      return { room, player: existing };
    }
    if (room.players.length >= ROOM_CAPACITY) fail('Cette partie est complète.');
    const player = newPlayer(name);
    room.players.push(player);
    return { room, player };
  }

  // « soft » : retour automatique, qui ne dérange pas un autre onglet déjà ouvert.
  resume(code, token, soft = false) {
    const room = this.get(code) || fail('Cette partie n’existe plus.');
    const player =
      room.players.find((p) => p.token === token) || fail('Votre place n’est plus réservée dans cette partie.');
    if (soft && player.connections) fail('Votre place est déjà ouverte ailleurs.');
    player.freed = false;
    return { room, player };
  }

  // Retire quelqu’un du salon (départ volontaire ou exclusion).
  remove(room, playerId) {
    const index = room.players.findIndex((p) => p.id === playerId);
    if (index < 0) return;
    if (room.game && room.game.phase !== 'end' && G.findPlayer(room.game, playerId)?.alive) {
      G.removePlayer(room.game, playerId);
      // Partie finie avant même la première question : rien à révéler.
      if (room.game.phase === 'end' && !room.game.question) {
        room.game = null;
        room.notice = 'Un joueur est parti : retour au salon.';
      }
    }
    room.players.splice(index, 1);
    if (!room.players.length) this.map.delete(room.code);
    else if (room.hostId === playerId) passHost(room);
  }

  sweep(now = Date.now(), idleMs = 2 * 3600e3, maxMs = 12 * 3600e3) {
    for (const [code, room] of this.map) {
      const idle = now - room.lastActivity;
      const empty = room.players.every((p) => !p.connections);
      if (idle > maxMs || (empty && idle > idleMs)) this.map.delete(code);
    }
  }
}

const newToken = () => randomBytes(18).toString('base64url');
const newPlayer = (name) => ({ id: randomUUID(), token: newToken(), name, connections: 0, freed: false });

// Donne le rôle d’hôte à la personne choisie, sinon au premier joueur connecté.
export function passHost(room, playerId = null) {
  const others = room.players.filter((p) => p.id !== room.hostId);
  const next = playerId ? others.find((p) => p.id === playerId) : others.find((p) => p.connections) ?? others[0];
  if (!next) return;
  room.hostId = next.id;
  // Seule la personne qui écrit peut finir d’écrire : sans elle, retour au salon.
  if (room.game?.phase === 'writing') {
    room.game = null;
    room.notice = 'L’hôte a changé : retour au salon.';
  }
}

const HOST_ONLY = new Set([
  'settings', 'start', 'write', 'startClock', 'startVote', 'eliminate', 'guess', 'next', 'lobby', 'kick', 'free', 'passHost',
]);

// Les joueurs ne font que lire leur question ; l’hôte mène la partie.
export function applyAction(rooms, room, player, action, { secondMs = 1000 } = {}) {
  const type = String(action?.type ?? '');
  if (HOST_ONLY.has(type) && player.id !== room.hostId) fail('Seul l’hôte peut faire ça.');
  const game = () => room.game || fail('La partie n’a pas encore commencé.');

  switch (type) {
    case 'read':
      G.markRead(game(), player.id);
      break;
    case 'settings':
      if (room.game) fail('Les réglages se changent dans le salon.');
      room.settings = G.cleanSettings(action.settings, room.settings);
      break;
    case 'start': {
      if (room.game) fail('La partie a déjà commencé.');
      // Sur mesure, l’hôte écrit les questions et ne joue pas.
      const gm = room.settings.source === 'custom' ? player : null;
      const players = room.players.filter((p) => p.connections && p.id !== gm?.id);
      room.game = G.createGame({
        players: players.map(({ id, name }) => ({ id, name })),
        settings: room.settings,
        gm,
        usedFamilies: room.usedFamilies,
      });
      room.notice = null;
      break;
    }
    case 'write':
      G.writeQuestions(game(), action);
      break;
    case 'startClock':
      G.startClock(game(), Date.now(), secondMs);
      break;
    case 'startVote':
      G.startVote(game());
      break;
    case 'eliminate':
      G.eliminate(game(), action.targetId ?? null);
      break;
    case 'guess':
      G.judgeGuess(game(), action.found === true);
      break;
    case 'next':
      G.nextTurn(game(), Boolean(action.sameQuestion));
      break;
    case 'lobby':
      game();
      room.game = null;
      break;
    case 'kick':
      if (action.playerId === player.id) fail('Utilisez « Quitter la partie ».');
      if (!room.players.some((p) => p.id === action.playerId)) fail('Ce joueur est déjà parti.');
      rooms.remove(room, action.playerId);
      break;
    case 'free': {
      const target = room.players.find((p) => p.id === action.playerId);
      if (!target || target.connections) fail('Seule la place d’un joueur déconnecté peut être libérée.');
      target.freed = true;
      break;
    }
    case 'passHost': {
      const target = room.players.find((p) => p.id === action.playerId);
      if (!target?.connections) fail('Ce joueur n’est pas connecté.');
      passHost(room, target.id);
      break;
    }
    default:
      fail('Action inconnue.');
  }
  if (room.game) room.usedFamilies = [...room.game.usedFamilies];
  room.lastActivity = Date.now();
}

// Ce que voit UN joueur : jamais la question ni le rôle des autres.
export function viewFor(room, player) {
  const view = {
    code: room.code,
    notice: room.notice,
    you: { id: player.id, name: player.name, isHost: player.id === room.hostId },
    settings: room.settings,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      connected: p.connections > 0,
      isHost: p.id === room.hostId,
      freed: p.freed,
    })),
    game: null,
  };
  const game = room.game;
  if (!game) return view;

  const me = G.findPlayer(game, player.id);
  const isGM = game.gm?.id === player.id;
  const over = game.phase === 'end';
  const alive = G.alivePlayers(game);

  view.game = {
    phase: game.phase,
    source: game.settings.source,
    questionNumber: game.questionNumber,
    turn: game.turn,
    gm: game.gm,
    isGM,
    inGame: Boolean(me),
    alive: Boolean(me?.alive),
    players: game.players.map((p) => ({
      id: p.id,
      name: p.name,
      alive: p.alive,
      ...(over || isGM ? { role: p.role } : {}),
    })),
    card: me ? G.cardFor(game, player.id) : null,
    gmQuestion: isGM && game.question ? { common: game.question.common, trap: game.question.trap } : null,
    // Combien ont lu : utile à l’hôte, sans dire qui.
    read: view.you.isHost ? alive.filter((p) => game.readers.includes(p.id)).length : null,
    clockLeft: game.clockEndsAt ? Math.max(0, game.clockEndsAt - Date.now()) : null,
    debateSeconds: game.settings.debateSeconds,
    timedOut: game.timedOut,
    lastResult: game.lastResult,
    remaining: ['result', 'guess'].includes(game.phase) ? G.remaining(game) : null,
    votesLeft: G.votesLeft(game),
    winner: game.winner,
    history: over ? game.history : null,
  };
  return view;
}
