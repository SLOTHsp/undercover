// Sauvegarde des parties sur disque : un redémarrage du serveur (mise à jour, veille)
// ne coupe plus une partie en cours. Les joueurs reprennent leur place tout seuls.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const VERSION = 1;

export function saveRooms(rooms, file) {
  const now = Date.now();
  const data = {
    version: VERSION,
    rooms: [...rooms.map.values()].map((room) => {
      const { clock, ...rest } = room;
      return {
        ...rest,
        // Le chrono repart avec le temps qui restait.
        resumeLeft: clock ? Math.max(0, clock.endsAt - now) : null,
        players: room.players.map((p) => ({ ...p, connections: 0 })),
      };
    }),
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
  if (data?.version !== VERSION || !Array.isArray(data.rooms)) return 0;
  let count = 0;
  for (const room of data.rooms) {
    if (!room?.code || !Array.isArray(room.players) || !room.players.length) continue;
    room.lastActivity = Date.now();
    room.clock = null;
    rooms.map.set(room.code, room);
    count++;
  }
  return count;
}
