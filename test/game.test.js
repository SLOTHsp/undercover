import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../public/shared/game.js';
import { FAMILIES } from '../public/shared/questions.js';

const people = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Joueur${i}` }));
const make = (n = 5, settings = {}, extra = {}) =>
  G.createGame({ players: people(n), settings: { ...G.defaultSettings(), ...settings }, ...extra });
const withRole = (g, role) => g.players.filter((p) => p.role === role);
const undercovers = (g) => withRole(g, 'undercover');
const civilians = (g) => withRole(g, 'joueur').filter((p) => p.alive);
// Un tour complet : vote, sortie, et tour suivant si la partie continue.
const out = (g, id) => { G.startVote(g); G.eliminate(g, id); };
const wrong = (g) => out(g, civilians(g)[0].id);

const variants = (family) =>
  family.a.flatMap((_, i) => (family.b ?? [null]).map((__, j) => [i, j]));

test('catalogue : questions bien formées, uniques, courtes et sans famille', () => {
  assert.ok(FAMILIES.length >= 200, `${FAMILIES.length} familles`);
  for (const level of G.LEVELS) assert.ok(FAMILIES.filter((f) => f.l === level.id).length >= 50, level.id);
  const familyWords = /(?<!\p{L})(m[èe]res?|p[èe]res?|mamans?|papas?|parents?|fr[èe]res?|s[œo]e?urs?|grands?-(m[èe]re|p[èe]re|parents?)|mamie|papy|papi|tonton|tata|oncle|tante|cousine?s?|famille|beaux?-\p{L}+|belles?-\p{L}+|enfants?|fils|filles?|neveu|ni[èe]ce)(?!\p{L})/iu;
  const all = [];
  for (const family of FAMILIES) {
    assert.ok(G.LEVELS.some((l) => l.id === family.l), family.id);
    assert.ok(family.a.length >= 2 && G.pairsOf(family).length >= 1, family.id);
    for (const name of ['Alice', 'Hugo', 'Marc', 'Yann']) {
      for (const [i, j] of variants(family)) {
        const q = G.fillPlayer(G.renderQuestion(family, i, j), name);
        assert.match(q, /^Qui de nous (pourrait|serait capable d[e’]) ?.+ \?$/, q);
        assert.doesNotMatch(q, /\bde [aàâeéèêiîoôuû]/i, q);
        assert.doesNotMatch(q, /[{}]| {2}|\bde de\b|\bde d’|\bde (Alice|Hugo)\b|d’(Marc|Yann)|\bde un\b/, q);
        assert.doesNotMatch(q, familyWords, q);
        assert.ok(q.length <= 95, `trop longue (${q.length}) : ${q}`);
        if (name === 'Marc') all.push(q);
      }
    }
  }
  assert.equal(new Set(all).size, all.length, all.filter((q, i) => all.indexOf(q) !== i).join('\n'));
  const short = all.filter((q) => q.length <= 70).length;
  assert.ok(short / all.length >= 0.8, `seulement ${short} courtes sur ${all.length}`);
});

test('catalogue : les deux sortes de paires à parts égales', () => {
  for (const level of G.LEVELS) {
    const families = FAMILIES.filter((f) => f.l === level.id);
    const angle = families.filter((f) => f.k === 'angle').length / families.length;
    assert.ok(angle >= 0.45 && angle <= 0.55, `${level.id} : ${angle}`);
  }
  let angle = 0;
  for (let n = 0; n < 2000; n++) {
    const id = make(4).question.familyId;
    if (FAMILIES.find((f) => f.id === id).k === 'angle') angle++;
  }
  assert.ok(angle > 880 && angle < 1120, `${angle} sur 2000`);
});

test('prénoms : élision et caractères spéciaux', () => {
  assert.equal(G.fillPlayer('la mère de {joueur}', 'Élodie'), 'la mère d’Élodie');
  assert.equal(G.fillPlayer('De {joueur} à {joueur}', 'Paul'), 'De Paul à Paul');
  assert.equal(G.fillPlayer('de {joueur}', '$&'), 'de $&');
  assert.equal(G.cleanName('  {joueur}\n  Léa  '), 'joueur Léa');
});

test('tirage : les deux questions ne diffèrent que par un élément', () => {
  for (let n = 0; n < 500; n++) {
    const g = make(4);
    const f = FAMILIES.find((x) => x.id === g.question.familyId);
    const all = [];
    for (const [i, j] of variants(f)) {
      for (const p of g.players) all.push({ i, j, who: p.name, q: G.fillPlayer(G.renderQuestion(f, i, j), p.name) });
    }
    const match = all.filter((c) => c.q === g.question.common).some((c) =>
      all.some((t) => t.q === g.question.trap && t.who === c.who && (c.i !== t.i) !== (c.j !== t.j)));
    assert.ok(match, `${g.question.common} / ${g.question.trap}`);
  }
});

test('niveaux respectés et pas de répétition de famille', () => {
  const g = make(4, { levels: ['adulte'] });
  const total = FAMILIES.filter((f) => f.l === 'adulte').length;
  const ids = [g.question.familyId];
  while (ids.length < total) ids.push(G.drawQuestion(g).familyId);
  assert.equal(new Set(ids).size, total);
  assert.ok(ids.every((id) => FAMILIES.find((f) => f.id === id).l === 'adulte'));
  assert.ok(G.drawQuestion(g).familyId); // le catalogue recommence
});

test('chacun sa carte : une seule question différente', () => {
  const g = make(6);
  assert.equal(undercovers(g).length, 1);
  assert.equal(g.phase, 'round');
  for (const p of g.players) {
    const expected = p.role === 'undercover' ? g.question.trap : g.question.common;
    assert.deepEqual(G.cardFor(g, p.id), { white: false, question: expected });
  }
  assert.equal(G.cardFor(g, 'inconnu'), null);
});

test('limites de joueurs selon les rôles', () => {
  const ok = [[3, {}], [12, {}], [6, { undercovers: 2 }], [5, { white: true }], [7, { undercovers: 2, white: true }]];
  const no = [[2, {}], [13, {}], [5, { undercovers: 2 }], [4, { white: true }], [6, { undercovers: 2, white: true }]];
  for (const [n, settings] of ok) {
    const g = make(n, settings);
    assert.equal(undercovers(g).length, settings.undercovers ?? 1);
    assert.equal(withRole(g, 'white').length, settings.white ? 1 : 0);
  }
  for (const [n, settings] of no) assert.throws(() => make(n, settings), G.GameError);
  assert.match(G.startProblem({ undercovers: 2, white: true }, 4), /7 joueurs avec deux undercovers et Mister White/);
  assert.equal(G.startProblem({ undercovers: 1, white: false }, 3), null);
});

test('rôles tirés au hasard, sans favoriser personne', () => {
  const seen = {};
  for (let n = 0; n < 6000; n++) {
    for (const p of make(6, { white: true }).players) if (p.role !== 'joueur') seen[p.role + p.id] = (seen[p.role + p.id] ?? 0) + 1;
  }
  assert.equal(Object.keys(seen).length, 12);
  for (const [key, n] of Object.entries(seen)) assert.ok(n > 850 && n < 1150, `${key} : ${n}`);
});

test('trouver l’undercover termine la partie', () => {
  const g = make(5);
  assert.throws(() => G.eliminate(g, 'p0'), G.GameError); // pas avant le vote
  out(g, undercovers(g)[0].id);
  assert.equal(g.phase, 'end');
  assert.equal(g.winner, 'joueurs');
});

test('mauvais choix : même undercover, même question ou nouvelle', () => {
  const g = make(6);
  const [u] = undercovers(g);
  const first = g.question;
  const [gone] = civilians(g);
  out(g, gone.id);
  assert.equal(g.phase, 'result');
  assert.deepEqual(g.lastResult, { eliminatedId: gone.id, role: 'joueur' });
  G.nextTurn(g, true);
  assert.equal(g.question, first);
  assert.deepEqual([g.questionNumber, g.turn], [1, 2]);
  wrong(g);
  G.nextTurn(g, false);
  assert.notEqual(g.question.familyId, first.familyId);
  assert.deepEqual([g.questionNumber, g.turn, g.history.length], [2, 3, 2]);
  assert.deepEqual(undercovers(g), [u]);
  // La personne sortie garde sa question, sans recevoir la nouvelle.
  assert.equal(G.cardFor(g, gone.id).question, first.common);
  assert.throws(() => { G.startVote(g); G.eliminate(g, gone.id); }, G.GameError);
});

test('l’undercover gagne quand il reste deux joueurs', () => {
  const g = make(3);
  wrong(g);
  assert.equal(g.phase, 'end');
  assert.equal(g.winner, 'undercover');
});

test('deux undercovers : il faut trouver les deux', () => {
  const g = make(7, { undercovers: 2 });
  const [a, b] = undercovers(g);
  out(g, a.id);
  assert.equal(g.phase, 'result');
  assert.deepEqual(G.remaining(g), { undercovers: 1, white: false });
  G.nextTurn(g, true);
  out(g, b.id);
  assert.equal(g.winner, 'joueurs');
});

test('personne ne sort : tout le monde reste, le tour compte', () => {
  const g = make(4, { short: true });
  assert.equal(G.votesLeft(g), 3);
  for (let left = 2; left >= 1; left--) {
    out(g, null);
    assert.equal(g.phase, 'result');
    assert.equal(g.lastResult.eliminatedId, null);
    assert.equal(G.alivePlayers(g).length, 4);
    assert.equal(G.votesLeft(g), left);
    G.nextTurn(g, true);
  }
  out(g, null);
  assert.equal(g.winner, 'undercover');

  const long = make(4);
  for (let n = 0; n < 10; n++) { out(long, null); G.nextTurn(long, true); }
  assert.equal(long.winner, null);
  assert.equal(G.votesLeft(long), null);
});

test('partie courte : un vote de plus par infiltré supplémentaire', () => {
  assert.equal(G.shortVotes({ undercovers: 1, white: false }), 3);
  assert.equal(G.shortVotes({ undercovers: 2, white: true }), 5);
  const g = make(12, { short: true });
  wrong(g); G.nextTurn(g, false);
  wrong(g); G.nextTurn(g, false);
  assert.equal(G.votesLeft(g), 1);
  out(g, undercovers(g)[0].id); // trouvé au tout dernier vote
  assert.equal(g.winner, 'joueurs');
});

test('Mister White : pas de question, et une dernière chance', () => {
  const g = make(6, { white: true });
  const [w] = withRole(g, 'white');
  assert.deepEqual(G.cardFor(g, w.id), { white: true, question: null });
  out(g, w.id);
  assert.equal(g.phase, 'guess');
  assert.equal(g.winner, null);
  assert.throws(() => G.nextTurn(g, true), G.GameError);
  G.judgeGuess(g, false);
  assert.equal(g.phase, 'result');
  assert.deepEqual(G.remaining(g), { undercovers: 1, white: false });
  assert.deepEqual(G.cardFor(g, w.id), { white: true, question: null });
  G.nextTurn(g, true);
  out(g, undercovers(g)[0].id);
  assert.equal(g.winner, 'joueurs');

  const lucky = make(5, { white: true });
  out(lucky, withRole(lucky, 'white')[0].id);
  G.judgeGuess(lucky, true);
  assert.deepEqual([lucky.phase, lucky.winner], ['end', 'white']);
});

test('qui gagne quand les joueurs normaux sont débordés', () => {
  const both = make(5, { white: true });
  wrong(both); G.nextTurn(both, true); wrong(both);
  assert.equal(both.winner, 'infiltres');

  const alone = make(5, { white: true });
  out(alone, undercovers(alone)[0].id); G.nextTurn(alone, true);
  wrong(alone); G.nextTurn(alone, true); wrong(alone);
  assert.equal(alone.winner, 'white');

  // Mister White rate sa chance au dernier vote d'une partie courte : l'undercover l'emporte.
  const last = make(8, { white: true, short: true });
  for (let n = 0; n < 3; n++) { out(last, null); G.nextTurn(last, true); }
  out(last, withRole(last, 'white')[0].id);
  G.judgeGuess(last, false);
  assert.equal(last.winner, 'undercover');
});

test('sur mesure : qui écrit ne joue pas, questions et rôles conservés', () => {
  const settings = { source: 'custom' };
  assert.throws(() => make(4, settings), G.GameError);
  assert.throws(() => make(4, settings, { gm: { id: 'p0', name: 'x' } }), G.GameError);
  const g = make(4, settings, { gm: { id: 'mj', name: 'MJ' } });
  assert.equal(g.phase, 'writing');
  assert.equal(G.cardFor(g, 'p0'), null);
  assert.throws(() => G.writeQuestions(g, { common: 'Qui ?', trap: 'qui ?' }), G.GameError);
  assert.throws(() => G.writeQuestions(g, { common: 'Qui ?', trap: '  ' }), G.GameError);
  G.writeQuestions(g, { common: 'A ?', trap: 'B ?' });
  assert.equal(G.cardFor(g, 'mj'), null);
  const [u] = undercovers(g);
  wrong(g);
  // Pas de nouvelle question sur mesure : le refus ne change rien à la partie.
  assert.throws(() => G.nextTurn(g, false), G.GameError);
  assert.equal(g.phase, 'result');
  assert.ok(g.lastResult);
  G.nextTurn(g, true);
  assert.equal(g.phase, 'round');
  assert.deepEqual([g.question.common, g.question.trap], ['A ?', 'B ?']);
  assert.deepEqual(undercovers(g), [u]);
});

test('lecture des cartes : une fois par joueur, remise à zéro à la question suivante', () => {
  const g = make(5);
  G.markRead(g, 'p0'); G.markRead(g, 'p0'); G.markRead(g, 'inconnu');
  assert.deepEqual(g.readers, ['p0']);
  out(g, null); G.nextTurn(g, true);
  assert.deepEqual(g.readers, ['p0']);
  out(g, null); G.nextTurn(g, false);
  assert.deepEqual(g.readers, []);
});

test('chrono : réglage borné, lancé à la demande, puis vote', () => {
  assert.equal(G.cleanSettings({}).debateSeconds, 120);
  assert.equal(G.cleanSettings({ debateSeconds: 90 }).debateSeconds, 90);
  for (const bad of [0, -15, 7, 315, '30', NaN]) assert.equal(G.cleanSettings({ debateSeconds: bad }).debateSeconds, 120);
  assert.equal(G.formatDuration(45), '45 s');
  assert.equal(G.formatDuration(75), '1 min 15');
  assert.equal(G.formatDuration(120), '2 min');

  const g = make(4);
  assert.equal(g.clockEndsAt, null);
  G.startClock(g, 1000);
  assert.equal(g.clockEndsAt, 121_000);
  G.startClock(g, 2000); // un second appui ne change rien
  assert.equal(g.clockEndsAt, 121_000);
  G.expireClock(g);
  assert.deepEqual([g.phase, g.timedOut, g.clockEndsAt], ['vote', true, null]);
  assert.throws(() => G.expireClock(g), G.GameError);
  assert.throws(() => G.startClock(g), G.GameError);
  G.eliminate(g, null); G.nextTurn(g, true);
  assert.deepEqual([g.timedOut, g.clockEndsAt], [false, null]); // le chrono se relance à chaque tour
});

test('réglages : seules les valeurs connues passent', () => {
  const clean = G.cleanSettings({ white: 'oui', short: 1, undercovers: 3, levels: ['x'], source: 'pirate', admin: true });
  assert.deepEqual(clean, G.defaultSettings());
  assert.equal(G.cleanSettings({ white: true, short: true }).white, true);
  assert.deepEqual(G.cleanSettings(null), G.defaultSettings());
});

test('départ d’un joueur en cours de partie', () => {
  const g = make(5);
  const [a, b] = civilians(g);
  G.markRead(g, a.id);
  G.removePlayer(g, a.id);
  assert.equal(g.winner, null);
  assert.deepEqual(g.readers, []);
  assert.throws(() => G.removePlayer(g, a.id), G.GameError);
  G.removePlayer(g, b.id);
  assert.equal(g.winner, null);
  G.removePlayer(g, undercovers(g)[0].id);
  assert.deepEqual([g.phase, g.winner], ['end', 'joueurs']);

  // Un départ pendant que Mister White devine ne lui vole pas sa chance.
  const h = make(5, { white: true });
  out(h, withRole(h, 'white')[0].id);
  G.removePlayer(h, undercovers(h)[0].id);
  assert.equal(h.phase, 'guess');
  G.judgeGuess(h, false);
  assert.equal(h.winner, 'joueurs');
});

test('parties au hasard : jamais bloquées, jamais incohérentes', () => {
  for (let n = 0; n < 4000; n++) {
    const count = 3 + (n % 10);
    const settings = { undercovers: 1 + (n % 2), white: n % 3 === 0, short: n % 5 === 0 };
    if (G.startProblem(settings, count)) continue;
    const g = make(count, settings);
    let steps = 0;
    while (g.phase !== 'end') {
      assert.ok(++steps < 400, `partie sans fin : ${JSON.stringify(g.settings)}`);
      const alive = G.alivePlayers(g);
      const roll = Math.random();
      if (roll < 0.04) { G.removePlayer(g, alive[0].id); continue; }
      if (g.phase === 'round') { if (roll < 0.5 && !g.clockEndsAt) G.startClock(g); else if (g.clockEndsAt && roll > 0.7) G.expireClock(g); else G.startVote(g); }
      else if (g.phase === 'vote') G.eliminate(g, roll < 0.2 ? null : alive[Math.floor(Math.random() * alive.length)].id);
      else if (g.phase === 'guess') G.judgeGuess(g, roll < 0.3);
      else G.nextTurn(g, roll < 0.5);
      for (const p of g.players) {
        const card = G.cardFor(g, p.id);
        assert.equal(card.white, p.role === 'white');
        if (p.alive && !card.white) assert.equal(card.question, p.role === 'undercover' ? g.question.trap : g.question.common);
      }
    }
    const hidden = G.alivePlayers(g).filter((p) => p.role !== 'joueur');
    assert.ok(['joueurs', 'white', 'undercover', 'infiltres'].includes(g.winner));
    if (g.winner === 'joueurs') assert.equal(hidden.length, 0);
    if (g.winner === 'undercover') assert.ok(hidden.length && hidden.every((p) => p.role === 'undercover'));
    if (g.winner === 'infiltres') assert.equal(new Set(hidden.map((p) => p.role)).size, 2);
    assert.equal(g.history.length, g.questionNumber);
  }
});
