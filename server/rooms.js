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
      gmId: null,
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

  resume(code, token) {
    const room = this.get(code) || fail('Cette partie n’existe plus.');
    const player =
      room.players.find((p) => p.token === token) || fail('Votre place n’est plus réservée dans cette partie.');
    player.freed = false;
    return { room, player };
  }

  // Retire quelqu’un du salon (départ volontaire ou exclusion).
  remove(room, playerId) {
    const index = room.players.findIndex((p) => p.id === playerId);
    if (index < 0) return;
    if (room.game && room.game.phase !== 'end') {
      if (room.game.gm?.id === playerId) {
        room.game = null;
        room.notice = 'Le maître du jeu est parti : retour au salon.';
      } else if (G.findPlayer(room.game, playerId)?.alive) {
        G.removePlayer(room.game, playerId);
        advance(room);
      }
    }
    room.players.splice(index, 1);
    if (room.gmId === playerId) room.gmId = null;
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

export function passHost(room) {
  const next =
    room.players.find((p) => p.id !== room.hostId && p.connections) ||
    room.players.find((p) => p.id !== room.hostId);
  if (next) room.hostId = next.id;
}

// Passe automatiquement à l’étape suivante quand tout le monde a répondu.
function advance(room) {
  const game = room.game;
  if (!game) return;
  if (game.phase === 'designation' && G.everyoneDesignated(game)) G.closeDesignation(game);
  else if (game.phase === 'vote' && G.everyoneVoted(game)) G.closeVote(game);
}

const HOST_ONLY = new Set(['settings', 'start', 'reveal', 'startVote', 'count', 'next', 'lobby', 'kick', 'free']);

export function applyAction(rooms, room, player, action) {
  const type = String(action?.type ?? '');
  if (HOST_ONLY.has(type) && player.id !== room.hostId) fail('Seul l’hôte peut faire ça.');
  const game = () => room.game || fail('La partie n’a pas encore commencé.');

  switch (type) {
    case 'settings': {
      if (room.game) fail('Les réglages se changent dans le salon.');
      room.settings = G.cleanSettings(action.settings, room.settings);
      if ('gmId' in action) {
        room.gmId = room.players.some((p) => p.id === action.gmId) ? action.gmId : null;
      }
      break;
    }
    case 'start': {
      if (room.game) fail('La partie a déjà commencé.');
      const custom = room.settings.source === 'custom';
      const gm = custom ? room.players.find((p) => p.id === room.gmId && p.connections) : null;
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
      if (game().gm?.id !== player.id) fail('Seul le maître du jeu écrit les questions.');
      G.writeQuestions(game(), action);
      break;
    case 'designate':
      G.designate(game(), player.id, action.targetId);
      advance(room);
      break;
    case 'reveal':
      if (!Object.keys(game().designations).length) fail('Personne n’a encore désigné quelqu’un.');
      G.closeDesignation(game());
      break;
    case 'startVote':
      G.startVote(game());
      break;
    case 'vote':
      G.castVote(game(), player.id, action.targetId);
      advance(room);
      break;
    case 'count':
      G.closeVote(game());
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
    gmId: room.gmId,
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
  const revealed = ['debate', 'vote', 'result', 'end'].includes(game.phase);

  view.game = {
    phase: game.phase,
    source: game.settings.source,
    questionNumber: game.questionNumber,
    gm: game.gm,
    isGM,
    inGame: Boolean(me),
    alive: Boolean(me?.alive),
    players: game.players.map((p) => ({
      id: p.id,
      name: p.name,
      alive: p.alive,
      ...(over || isGM ? { undercover: p.undercover } : {}),
    })),
    myQuestion: me ? G.questionFor(game, player.id) : null,
    gmQuestion: isGM && game.question ? { common: game.question.common, trap: game.question.trap } : null,
    designated: Object.keys(game.designations),
    designations: revealed ? game.designations : null,
    myDesignation: game.designations[player.id] ?? null,
    voted: Object.keys(game.votes),
    timedOut: game.timedOut,
    debateSeconds: game.settings.debateSeconds,
    debateLeft:
      game.phase === 'debate' && room.clock ? Math.max(0, room.clock.endsAt - Date.now()) : null,
    myVote: game.votes[player.id] ?? null,
    candidates: game.candidates,
    lastResult: game.lastResult,
    winner: game.winner,
    history: over ? game.history : null,
  };
  return view;
}
