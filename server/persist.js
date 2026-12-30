// Sauvegarde des parties sur disque : un redémarrage du serveur ne coupe plus
// une partie en cours. Les joueurs reprennent leur place tout seuls.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { GAME_VERSION } from '../public/shared/game.js';

export function saveRooms(rooms, file) {
  const now = Date.now();
  const data = {
    version: GAME_VERSION,
    rooms: [...rooms.map.values()].map((room) => ({
      ...room,
      // Le chrono repartira avec le temps qui restait.
      clockLeft: room.game?.clockEndsAt ? Math.max(0, room.game.clockEndsAt - now) : null,
      players: room.players.map((p) => ({ ...p, connections: 0 })),
    })),
  };
  mkdirSync(dirname(file), { recursive: true });
  const temp = `${file}.tmp`;
  writeFileSync(temp, JSON.stringify(data));
  renameSync(temp, file);
}

export function loadRooms(rooms, file) {
  let data;
  try {
    data = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return 0; // pas de sauvegarde, ou illisible : on repart de zéro
  }
  if (data?.version !== GAME_VERSION || !Array.isArray(data.rooms)) return 0;
  let count = 0;
  for (const { clockLeft, ...room } of data.rooms) {
    if (!room.code || !Array.isArray(room.players) || !room.players.length) continue;
    room.lastActivity = Date.now();
    if (room.game && clockLeft !== null) room.game.clockEndsAt = Date.now() + clockLeft;
    rooms.map.set(room.code, room);
    count++;
  }
  return count;
}
