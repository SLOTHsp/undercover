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

test('redémarrage : la partie, les places et le chrono sont retrouvés', async (t) => {
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const dir = mkdtempSync(`${tmpdir()}/uc-`);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const dataFile = `${dir}/rooms.json`;

  const first = await startServer({ port: 0, dataFile });
  let sockets = [];
  const join = async (port, event, payload) => {
    const socket = io(`http://localhost:${port}`, { forceNew: true, transports: ['websocket'] });
    sockets.push(socket);
    const c = { socket, state: null };
    socket.on('state', (s) => (c.state = s));
    await new Promise((r) => socket.on('connect', r));
    c.reply = await socket.timeout(2000).emitWithAck(event, payload);
    await wait(60);
    return c;
  };
  const host = await join(first.port, 'create', { name: 'Ana' });
  const code = host.reply.code;
  const others = [];
  for (const name of ['Bob', 'Cléo']) others.push(await join(first.port, 'join', { code, name }));
  await host.socket.timeout(2000).emitWithAck('action', { type: 'start' });
  await wait(80);
  const before = others[0].state.game.myQuestion;
  const sessions = [host, ...others].map((c) => ({ code, token: c.reply.token }));
  sockets.forEach((s) => s.close());
  await first.close(); // sauvegarde à l'arrêt

  const second = await startServer({ port: 0, dataFile });
  t.after(() => second.close());
  assert.equal(second.restored, 1);
  sockets = [];
  t.after(() => sockets.forEach((s) => s.close()));
  const back = await join(second.port, 'resume', sessions[1]);
  assert.ok(back.reply.ok, back.reply.error);
  assert.equal(back.state.game.myQuestion, before);
  assert.equal(back.state.game.phase, 'designation');
  assert.equal(back.state.players.find((p) => p.name === 'Ana').connected, false);
  const stranger = await join(second.port, 'resume', { code, token: 'faux' });
  assert.equal(stranger.reply.ok, false);
});

test('partie complète, sans fuite des questions ni des rôles', async (t) => {
  const { server, table } = await setup(t);
  const { clients, code } = await table(['Ana', 'Bob', 'Cléo', 'Dan']);
  const [host] = clients;
  assert.equal((await clients[1].act('start')).ok, false);
  assert.ok((await host.act('start')).ok);

  const game = server.rooms.get(code).game;
  for (const c of clients) {
    const g = c.state.game;
    const me = game.players.find((p) => p.id === c.state.you.id);
    assert.equal(g.myQuestion, me.undercover ? game.question.trap : game.question.common);
    const wire = JSON.stringify(c.state);
    assert.ok(!wire.includes(me.undercover ? game.question.common : game.question.trap));
    assert.ok(!wire.includes('"undercover":'));
    assert.ok(!wire.includes('token'));
    assert.equal(g.history, null);
  }

  // Les désignations restent cachées tant que tout le monde n’a pas choisi.
  const ids = clients.map((c) => c.state.you.id);
  for (let i = 0; i < 3; i++) await clients[i].act('designate', { targetId: ids[i] });
  assert.equal(host.state.game.designations, null);
  await clients[3].act('designate', { targetId: ids[0] });
  assert.equal(host.state.game.phase, 'debate');
  assert.equal(Object.keys(host.state.game.designations).length, 4);

  await host.act('startVote');
  const u = game.players.find((p) => p.undercover).id;
  const other = ids.find((id) => id !== u);
  for (let i = 0; i < 4; i++) {
    await clients[i].act('vote', { targetId: ids[i] === u ? other : u });
  }
  assert.equal(host.state.game.phase, 'end');
  assert.equal(host.state.game.winner, 'joueurs');
  assert.equal(host.state.game.history.length, 1);
  assert.ok(host.state.game.players.some((p) => p.undercover));
  await host.act('lobby');
  assert.equal(host.state.game, null);
});

test('sur mesure : le maître du jeu écrit et voit le rôle, pas les joueurs', async (t) => {
  const { table } = await setup(t);
  const { clients } = await table(['MJ', 'Ana', 'Bob', 'Cléo']);
  const [gm, ana] = clients;
  await gm.act('settings', { settings: { source: 'custom' }, gmId: gm.state.you.id });
  assert.ok((await gm.act('start')).ok);
  assert.equal((await ana.act('write', { common: 'A ?', trap: 'B ?' })).ok, false);
  assert.ok((await gm.act('write', { common: 'A ?', trap: 'B ?' })).ok);
  assert.ok(gm.state.game.players.some((p) => p.undercover));
  assert.equal(gm.state.game.myQuestion, null);
  assert.ok(!JSON.stringify(ana.state).includes('"undercover":'));
  assert.equal(ana.state.game.gmQuestion, null);
});

test('reconnexion, place libérée, exclusion et nouveau venu', async (t) => {
  const { client, table } = await setup(t);
  const { clients, code } = await table(['Ana', 'Bob', 'Cléo', 'Dan']);
  const [host, bob, cleo, dan] = clients;
  await host.act('start');
  const question = bob.state.game.myQuestion;

  bob.socket.close();
  await wait(60);
  const back = await client();
  assert.ok((await back.send('resume', bob.session)).ok);
  assert.equal(back.state.game.myQuestion, question);

  const late = await client();
  await late.send('join', { code, name: 'Eve' });
  assert.equal(late.state.game.inGame, false);
  assert.equal(late.state.game.myQuestion, null);

  cleo.socket.close();
  await wait(60);
  const thief = await client();
  assert.equal((await thief.send('join', { code, name: 'cleo' })).ok, false);
  await host.act('free', { playerId: cleo.state.you.id });
  assert.ok((await thief.send('join', { code, name: 'cleo' })).ok);
  const stale = await client();
  assert.equal((await stale.send('resume', cleo.session)).ok, false);

  await host.act('kick', { playerId: dan.state.you.id });
  assert.equal(dan.removed, true);
});

test('chrono : le serveur passe au vote à la fin des justifications', async (t) => {
  // 1 « seconde » de jeu = 20 ms, soit un chrono de 15 s réduit à 300 ms.
  const { table } = await setup(t, { secondMs: 20 });
  const { clients } = await table(['Ana', 'Bob', 'Cléo', 'Dan']);
  const [host, bob] = clients;
  const ids = clients.map((c) => c.state.you.id);
  await host.act('settings', { settings: { debateSeconds: 15 } });
  await host.act('start');
  assert.equal(host.state.game.debateLeft, null);
  for (const c of clients) await c.act('designate', { targetId: ids[0] });
  assert.ok(bob.state.game.debateLeft > 0 && bob.state.game.debateLeft <= 300);
  await wait(450);
  assert.equal(bob.state.game.phase, 'vote');
  assert.equal(bob.state.game.timedOut, true);
  await wait(450); // le vote, lui, n'est pas chronométré
  assert.equal(bob.state.game.phase, 'vote');

  // Passage au vote avant la fin : l'ancien chrono ne se déclenche plus.
  await host.act('lobby');
  await host.act('start');
  for (const c of clients) await c.act('designate', { targetId: ids[0] });
  await host.act('startVote');
  assert.equal(host.state.game.timedOut, false);
  for (let i = 0; i < 4; i++) await clients[i].act('vote', { targetId: ids[(i + 1) % 4] });
  await wait(400);
  assert.equal(host.state.game.timedOut, false);
});

test('l’hôte absent est remplacé', async (t) => {
  const { table } = await setup(t, { hostGraceMs: 50 });
  const { clients } = await table(['Ana', 'Bob']);
  clients[0].socket.close();
  await wait(200);
  assert.equal(clients[1].state.you.isHost, true);
});

test('demandes invalides refusées sans planter', async (t) => {
  const { client } = await setup(t);
  const c = await client();
  for (const [event, payload] of [['join', null], ['join', { code: 'ZZZZ', name: 'a' }], ['create', {}], ['action', { type: 'start' }], ['resume', { code: {}, token: 3 }], ['create', 'texte']]) {
    assert.equal((await c.send(event, payload)).ok, false, event);
  }
  assert.ok((await c.send('create', { name: 'Ana' })).ok);
  assert.equal((await c.act('n’importe quoi')).ok, false);
  assert.equal((await c.act('designate', { targetId: 'x' })).ok, false);
});
