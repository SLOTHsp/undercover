import test from 'node:test';
import assert from 'node:assert/strict';
import { io } from 'socket.io-client';
import { startServer } from '../server/index.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function setup(t, options) {
  const server = await startServer({ port: 0, ...options });
  const sockets = [];
  t.after(async () => {
    sockets.forEach((s) => s.close());
    await server.close();
  });
  const client = async () => {
    const socket = io(`http://localhost:${server.port}`, { forceNew: true, transports: ['websocket'] });
    sockets.push(socket);
    const c = { socket, state: null, removed: false };
    socket.on('state', (s) => (c.state = s));
    socket.on('removed', () => (c.removed = true));
    c.send = async (event, payload) => {
      const reply = await socket.timeout(2000).emitWithAck(event, payload);
      await wait(40);
      return reply;
    };
    c.act = (type, extra = {}) => c.send('action', { type, ...extra });
    await new Promise((r) => socket.on('connect', r));
    return c;
  };
  const table = async (names) => {
    const clients = [];
    let code;
    for (const name of names) {
      const c = await client();
      const reply = await c.send(code ? 'join' : 'create', { code, name });
      assert.ok(reply.ok, reply.error);
      code ??= reply.code;
      c.session = { code, token: reply.token };
      clients.push(c);
    }
    return { clients, code };
  };
  return { server, client, table };
}

const roleIn = (server, code) => (role) => server.rooms.get(code).game.players.filter((p) => p.role === role).map((p) => p.id);
const byId = (clients, id) => clients.find((c) => c.state.you.id === id);

test('partie complète menée par l’hôte, sans fuite des questions ni des rôles', async (t) => {
  const { server, table } = await setup(t);
  const { clients, code } = await table(['Ana', 'Bob', 'Cléo', 'Dan', 'Eve', 'Félix']);
  const [host, bob] = clients;
  assert.equal((await bob.act('start')).ok, false);
  await host.act('settings', { settings: { white: true } });
  assert.ok((await host.act('start')).ok);
  const role = roleIn(server, code);
  const [u] = role('undercover');
  const [w] = role('white');

  const noLeak = () => {
    const { question, phase } = server.rooms.get(code).game;
    if (phase === 'end') return;
    for (const c of clients) {
      const { id } = c.state.you;
      const wire = JSON.stringify(c.state);
      if (id !== u) assert.ok(!wire.includes(question.trap), `${phase} : question piège visible`);
      if (id === u || id === w) assert.ok(!wire.includes(question.common), `${phase} : question commune visible`);
      assert.deepEqual(c.state.game.card.white, id === w);
      assert.ok(!wire.includes('"role":"undercover"'));
      if (phase === 'round' || phase === 'vote') assert.ok(!wire.includes('"role"'), `${phase} : rôle visible`);
      assert.ok(!wire.includes('token') && !wire.includes('readers') && !wire.includes('usedFamilies'));
      assert.equal(c.state.game.history, null);
      if (c !== host) assert.equal(c.state.game.read, null);
    }
  };
  noLeak();

  // Les joueurs ne peuvent rien faire d'autre que lire.
  await bob.act('read');
  assert.equal(host.state.game.read, 1);
  for (const type of ['startClock', 'startVote', 'eliminate', 'guess', 'next', 'lobby', 'kick', 'free', 'passHost', 'write', 'settings']) {
    assert.equal((await bob.act(type, { targetId: u, playerId: u })).ok, false, type);
  }
  assert.equal(host.state.game.phase, 'round');

  await host.act('startVote');
  noLeak();
  const [civil] = role('joueur').filter((id) => id !== host.state.you.id);
  await host.act('eliminate', { targetId: civil });
  assert.equal(bob.state.game.phase, 'result');
  assert.deepEqual(bob.state.game.lastResult, { eliminatedId: civil, role: 'joueur' });
  assert.deepEqual(bob.state.game.remaining, { undercovers: 1, white: true });
  noLeak();
  const kept = byId(clients, civil).state.game.card.question;
  await host.act('next', { sameQuestion: false });
  assert.equal(byId(clients, civil).state.game.card.question, kept);
  assert.equal(byId(clients, civil).state.game.alive, false);
  noLeak();

  await host.act('startVote');
  await host.act('eliminate', { targetId: w });
  assert.equal(bob.state.game.phase, 'guess');
  noLeak();
  await host.act('guess', { found: false });
  assert.equal(bob.state.game.phase, 'result');
  await host.act('next', { sameQuestion: true });
  await host.act('startVote');
  await host.act('eliminate', { targetId: u });
  for (const c of clients) {
    assert.deepEqual([c.state.game.phase, c.state.game.winner, c.state.game.history.length], ['end', 'joueurs', 2]);
    assert.ok(c.state.game.players.some((p) => p.role === 'white'));
  }
  await host.act('lobby');
  assert.equal(bob.state.game, null);
});

test('sur mesure : l’hôte écrit, voit les rôles et ne joue pas', async (t) => {
  const { table } = await setup(t);
  const { clients } = await table(['Hôte', 'Ana', 'Bob', 'Cléo']);
  const [host, ana] = clients;
  await host.act('settings', { settings: { source: 'custom' } });
  assert.ok((await host.act('start')).ok);
  assert.equal(ana.state.game.card, null);
  assert.equal((await ana.act('write', { common: 'A ?', trap: 'B ?' })).ok, false);
  assert.ok((await host.act('write', { common: 'A ?', trap: 'B ?' })).ok);
  assert.ok(host.state.game.players.some((p) => p.role === 'undercover'));
  assert.equal(host.state.game.players.length, 3);
  assert.equal(host.state.game.card, null);
  assert.ok(!JSON.stringify(ana.state).includes('"role"'));
  assert.equal(ana.state.game.gmQuestion, null);

  // L'hôte s'en va après avoir écrit : la partie continue avec un autre hôte.
  await host.send('leave', {});
  await wait(60);
  assert.equal(ana.state.you.isHost, true);
  assert.equal(ana.state.game.phase, 'round');
  assert.ok((await ana.act('startVote')).ok);
});

test('sur mesure : l’hôte change avant d’avoir écrit, retour au salon', async (t) => {
  const { table } = await setup(t);
  const { clients } = await table(['Hôte', 'Ana', 'Bob', 'Cléo']);
  const [host, ana] = clients;
  await host.act('settings', { settings: { source: 'custom' } });
  await host.act('start');
  await host.act('passHost', { playerId: ana.state.you.id });
  assert.equal(ana.state.you.isHost, true);
  assert.equal(ana.state.game, null);
  assert.match(ana.state.notice, /salon/);
});

test('reconnexion, place libérée, exclusion et retardataire', async (t) => {
  const { client, table } = await setup(t);
  const { clients, code } = await table(['Ana', 'Bob', 'Cléo', 'Dan', 'Eve']);
  const [host, bob, cleo, dan] = clients;
  await host.act('start');
  const { card } = bob.state.game;

  bob.socket.close();
  await wait(60);
  const back = await client();
  assert.ok((await back.send('resume', bob.session)).ok);
  assert.deepEqual(back.state.game.card, card);

  const late = await client();
  await late.send('join', { code, name: 'Zoé' });
  assert.deepEqual([late.state.game.inGame, late.state.game.card], [false, null]);
  await late.act('read');
  assert.equal(host.state.game.read, 0);

  cleo.socket.close();
  await wait(60);
  const thief = await client();
  assert.equal((await thief.send('join', { code, name: 'cleo' })).ok, false);
  await host.act('free', { playerId: cleo.state.you.id });
  assert.ok((await thief.send('join', { code, name: 'cleo' })).ok);
  assert.ok(thief.state.game.card);
  const stale = await client();
  assert.equal((await stale.send('resume', cleo.session)).ok, false);

  await host.act('kick', { playerId: dan.state.you.id });
  assert.equal(dan.removed, true);
  await host.act('lobby');
  await host.act('start');
  assert.equal(late.state.game.inGame, true); // il joue la partie suivante
});

test('chrono : lancé par l’hôte, vu par tous, puis vote', async (t) => {
  // 1 « seconde » de jeu = 20 ms, soit un chrono de 15 s réduit à 300 ms.
  const { table } = await setup(t, { secondMs: 20 });
  const { clients } = await table(['Ana', 'Bob', 'Cléo', 'Dan']);
  const [host, bob] = clients;
  await host.act('settings', { settings: { debateSeconds: 15 } });
  await host.act('start');
  assert.equal(bob.state.game.clockLeft, null);
  await wait(400);
  assert.equal(bob.state.game.phase, 'round'); // sans chrono, rien n'avance tout seul
  await host.act('startClock');
  assert.ok(bob.state.game.clockLeft > 0 && bob.state.game.clockLeft <= 300);
  const { clockLeft } = bob.state.game;
  await host.act('startClock'); // un second appui ne relance pas le chrono
  assert.ok(bob.state.game.clockLeft < clockLeft);
  await wait(450);
  assert.deepEqual([bob.state.game.phase, bob.state.game.timedOut], ['vote', true]);
  await wait(400); // le vote, lui, n'est pas chronométré
  assert.equal(bob.state.game.phase, 'vote');

  // Vote avancé par l'hôte : l'ancien chrono ne se déclenche plus.
  await host.act('eliminate', {});
  await host.act('next', { sameQuestion: true });
  await host.act('startClock');
  await host.act('startVote');
  await host.act('eliminate', {});
  await host.act('next', { sameQuestion: true });
  await wait(400);
  assert.deepEqual([bob.state.game.phase, bob.state.game.timedOut], ['round', false]);

  // Retour au salon pendant le chrono : rien ne se passe ensuite.
  await host.act('startClock');
  await host.act('lobby');
  await wait(400);
  assert.equal(bob.state.game, null);
});

test('hôte absent : relais automatique, ou passé à la main', async (t) => {
  const { client, table } = await setup(t, { hostGraceMs: 80 });
  const { clients } = await table(['Ana', 'Bob', 'Cléo']);
  const [ana, bob, cleo] = clients;
  // Une coupure courte ne change rien.
  ana.socket.close();
  await wait(30);
  const again = await client();
  await again.send('resume', ana.session);
  await wait(150);
  assert.equal(again.state.you.isHost, true);
  assert.equal((await again.act('passHost', { playerId: 'x' })).ok, false);
  await again.act('passHost', { playerId: cleo.state.you.id });
  assert.deepEqual([again.state.you.isHost, bob.state.you.isHost, cleo.state.you.isHost], [false, false, true]);
  cleo.socket.close();
  await wait(200);
  assert.equal([again, bob].filter((c) => c.state.you.isHost).length, 1);
});

test('redémarrage : partie, places et chrono retrouvés, même sans l’hôte', async (t) => {
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const dir = mkdtempSync(`${tmpdir()}/uc-`);
  const dataFile = `${dir}/rooms.json`;
  const sockets = [];
  const join = async (port, event, payload) => {
    const socket = io(`http://localhost:${port}`, { forceNew: true, transports: ['websocket'] });
    sockets.push(socket);
    const c = { socket, state: null };
    socket.on('state', (s) => (c.state = s));
    await new Promise((r) => socket.on('connect', r));
    c.act = (type, extra) => socket.timeout(2000).emitWithAck('action', { type, ...extra });
    c.reply = await socket.timeout(2000).emitWithAck(event, payload);
    await wait(60);
    return c;
  };
  const first = await startServer({ port: 0, dataFile });
  const host = await join(first.port, 'create', { name: 'Ana' });
  const { code } = host.reply;
  const others = [];
  for (const name of ['Bob', 'Cléo', 'Dan']) others.push(await join(first.port, 'join', { code, name }));
  await host.act('settings', { settings: { debateSeconds: 60 } });
  await host.act('start');
  await host.act('startClock');
  await wait(300);
  const { card, clockLeft } = others[0].state.game;
  sockets.splice(0).forEach((s) => s.close());
  await first.close(); // sauvegarde à l'arrêt

  await wait(300); // le temps de panne ne compte pas
  const second = await startServer({ port: 0, dataFile, hostGraceMs: 100 });
  t.after(async () => {
    sockets.forEach((s) => s.close());
    await second.close();
    rmSync(dir, { recursive: true, force: true });
  });
  assert.equal(second.restored, 1);
  await wait(200); // personne n'est là : la place de l'hôte attend
  const back = await join(second.port, 'resume', { code, token: others[0].reply.token });
  assert.ok(back.reply.ok, back.reply.error);
  assert.deepEqual(back.state.game.card, card);
  assert.ok(back.state.game.clockLeft > 57_000 && back.state.game.clockLeft < clockLeft, back.state.game.clockLeft);
  await wait(200);
  assert.equal(back.state.you.isHost, true); // l'hôte n'est pas revenu
  assert.ok((await back.act('startVote')).ok);
  const stranger = await join(second.port, 'resume', { code, token: 'faux' });
  assert.equal(stranger.reply.ok, false);
});

test('demandes invalides refusées sans planter', async (t) => {
  const { client } = await setup(t);
  const c = await client();
  for (const [event, payload] of [['join', null], ['join', { code: 'ZZZZ', name: 'a' }], ['create', {}], ['action', { type: 'start' }], ['resume', { code: {}, token: 3 }], ['create', 'texte']]) {
    assert.equal((await c.send(event, payload)).ok, false, event);
  }
  assert.ok((await c.send('create', { name: 'Ana' })).ok);
  assert.equal((await c.act('n’importe quoi')).ok, false);
  assert.equal((await c.act('eliminate', { targetId: 'x' })).ok, false);
});
