import { createServer } from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { GameError, expireDebate } from '../public/shared/game.js';
import { Rooms, applyAction, passHost, viewFor } from './rooms.js';

const PUBLIC_DIR = fileURLToPath(new URL('../public', import.meta.url));

export function startServer({ port = 3000, hostGraceMs = 90_000, secondMs = 1000 } = {}) {
  const app = express();
  app.disable('x-powered-by');
  const rooms = new Rooms();

  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy':
        "default-src 'self'; connect-src 'self' ws: wss:; base-uri 'none'; frame-ancestors 'none'",
    });
    next();
  });
  app.get('/healthz', (req, res) => res.json({ ok: true, rooms: rooms.map.size }));
  app.use(express.static(PUBLIC_DIR, { setHeaders: (res) => res.set('Cache-Control', 'no-cache') }));

  const http = createServer(app);
  const io = new Server(http, { maxHttpBufferSize: 10_000 });
  const hostTimers = new Map();

  const clocks = new Map();

  // Lance, garde ou arrête le chrono selon l'étape de la partie.
  const syncClock = (room) => {
    const { game, code } = room;
    const running = rooms.map.get(code) === room && game?.phase === 'debate' && game.settings.debateSeconds;
    if (running && room.clock?.game === game && room.clock.round === game.debateRound) return;
    clearTimeout(clocks.get(code));
    clocks.delete(code);
    room.clock = null;
    if (!running) return;
    const duration = game.settings.debateSeconds * secondMs;
    const clock = { game, round: game.debateRound, endsAt: Date.now() + duration };
    room.clock = clock;
    const timer = setTimeout(() => {
      if (rooms.map.get(code) !== room || room.clock !== clock) return;
      if (room.game !== game || game.phase !== 'debate') return;
      expireDebate(game);
      broadcast(room);
    }, duration);
    timer.unref?.();
    clocks.set(code, timer);
  };

  const broadcast = (room) => {
    syncClock(room);
    for (const socket of io.sockets.sockets.values()) {
      const { code, playerId } = socket.data;
      if (code !== room.code) continue;
      const player = room.players.find((p) => p.id === playerId);
      if (player && rooms.map.has(room.code)) {
        socket.emit('state', viewFor(room, player));
      } else {
        socket.data = {};
        socket.emit('removed');
      }
    }
  };

  const detach = (socket) => {
    const { code, playerId } = socket.data;
    socket.data = {};
    const room = code && rooms.get(code);
    const player = room?.players.find((p) => p.id === playerId);
    if (!player) return;
    player.connections = Math.max(0, player.connections - 1);
    room.lastActivity = Date.now();
    // Si l’hôte ne revient pas, un autre joueur prend le relais.
    if (!player.connections && room.hostId === player.id) {
      clearTimeout(hostTimers.get(code));
      const timer = setTimeout(() => {
        hostTimers.delete(code);
        const host = room.players.find((p) => p.id === room.hostId);
        if (rooms.map.has(code) && !host?.connections && room.players.some((p) => p.connections)) {
          passHost(room);
          broadcast(room);
        }
      }, hostGraceMs);
      timer.unref?.();
      hostTimers.set(code, timer);
    }
    broadcast(room);
  };

  const attach = (socket, room, player) => {
    detach(socket);
    socket.data = { code: room.code, playerId: player.id };
    player.connections += 1;
    room.lastActivity = Date.now();
    // L’ancien appareil d’une place reprise est déconnecté de la partie.
    broadcast(room);
    return { code: room.code, token: player.token };
  };

  io.on('connection', (socket) => {
    socket.data = {};
    let budget = 30;
    const refill = setInterval(() => (budget = 30), 3000);

    const handle = (event, run) => {
      socket.on(event, (payload, ack) => {
        const reply = typeof ack === 'function' ? ack : () => {};
        try {
          if (budget-- <= 0) throw new GameError('Trop de demandes : patientez quelques secondes.');
          reply({ ok: true, ...run(payload ?? {}) });
        } catch (error) {
          if (!(error instanceof GameError)) console.error(error);
          reply({ ok: false, error: error instanceof GameError ? error.message : 'Une erreur est survenue.' });
        }
      });
    };

    handle('create', ({ name }) => {
      const { room, player } = rooms.create(name);
      return attach(socket, room, player);
    });
    handle('join', ({ code, name }) => {
      const { room, player } = rooms.join(code, name);
      return attach(socket, room, player);
    });
    handle('resume', ({ code, token }) => {
      const { room, player } = rooms.resume(code, token);
      return attach(socket, room, player);
    });
    handle('action', (action) => {
      const room = socket.data.code && rooms.get(socket.data.code);
      const player = room?.players.find((p) => p.id === socket.data.playerId);
      if (!player) throw new GameError('Vous n’êtes plus dans la partie.');
      applyAction(rooms, room, player, action);
      broadcast(room);
      return {};
    });
    handle('leave', () => {
      const room = socket.data.code && rooms.get(socket.data.code);
      const { playerId } = socket.data;
      socket.data = {};
      if (room) {
        rooms.remove(room, playerId);
        broadcast(room);
      }
      return {};
    });

    socket.on('disconnect', () => {
      clearInterval(refill);
      detach(socket);
    });
  });

  const sweeper = setInterval(() => rooms.sweep(), 10 * 60e3);
  sweeper.unref();

  return new Promise((resolve) => {
    http.listen(port, () => {
      resolve({
        port: http.address().port,
        rooms,
        close: () =>
          new Promise((done) => {
            clearInterval(sweeper);
            hostTimers.forEach(clearTimeout);
            clocks.forEach(clearTimeout);
            io.close(() => done());
          }),
      });
    });
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { port } = await startServer({ port: Number(process.env.PORT) || 3000 });
  console.log(`Undercover : http://localhost:${port}`);
}
