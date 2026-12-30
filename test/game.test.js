import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../public/shared/game.js';
import { FAMILIES } from '../public/shared/questions.js';

const people = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Joueur${i}` }));
const make = (n = 5, settings = {}, extra = {}) =>
  G.createGame({ players: people(n), settings: { ...G.defaultSettings(), ...settings }, ...extra });
const undercovers = (g) => g.players.filter((p) => p.undercover);
const civilians = (g) => g.players.filter((p) => !p.undercover);
const toVote = (g) => { G.closeDesignation(g); G.startVote(g); };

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

test('un seul undercover reçoit la question différente', () => {
  const g = make(6);
  assert.equal(undercovers(g).length, 1);
  for (const p of g.players) {
    assert.equal(G.questionFor(g, p.id), p.undercover ? g.question.trap : g.question.common);
  }
});

test('limites de joueurs', () => {
  assert.throws(() => make(2), G.GameError);
  assert.throws(() => make(13), G.GameError);
  assert.throws(() => make(5, { undercovers: 2 }), G.GameError);
  assert.equal(undercovers(make(6, { undercovers: 2 })).length, 2);
});

test('on peut se désigner soi-même mais pas voter contre soi', () => {
  const g = make(4);
  G.designate(g, 'p0', 'p0');
  toVote(g);
  assert.throws(() => G.castVote(g, 'p0', 'p0'), G.GameError);
});

test('trouver l’undercover termine la partie', () => {
  const g = make(5);
  toVote(g);
  const [u] = undercovers(g);
  for (const p of g.players) G.castVote(g, p.id, p.id === u.id ? civilians(g)[0].id : u.id);
  G.closeVote(g);
  assert.equal(g.phase, 'end');
  assert.equal(g.winner, 'joueurs');
});

test('vote raté : même undercover, même question ou nouvelle', () => {
  const g = make(6);
  const [u] = undercovers(g);
  const first = g.question;
  toVote(g);
  G.eliminate(g, civilians(g)[0].id);
  assert.equal(g.phase, 'result');
  assert.equal(g.lastResult.wasUndercover, false);
  G.nextTurn(g, true);
  assert.equal(g.question, first);
  assert.equal(g.questionNumber, 1);
  toVote(g);
  G.eliminate(g, civilians(g)[1].id);
  G.nextTurn(g, false);
  assert.notEqual(g.question.familyId, first.familyId);
  assert.equal(g.history.length, 2);
  assert.deepEqual(undercovers(g), [u]);
});

test('l’undercover gagne quand il reste deux joueurs', () => {
  const g = make(3);
  toVote(g);
  G.eliminate(g, civilians(g)[0].id);
  assert.equal(g.phase, 'end');
  assert.equal(g.winner, 'undercover');
});

test('deux undercovers : il faut trouver les deux', () => {
  const g = make(7, { undercovers: 2 });
  const [a, b] = undercovers(g);
  toVote(g);
  G.eliminate(g, a.id);
  assert.equal(g.phase, 'result');
  G.nextTurn(g, true);
  toVote(g);
  G.eliminate(g, b.id);
  assert.equal(g.winner, 'joueurs');
});

test('égalité : revote entre ex æquo, puis personne n’est éliminé', () => {
  const g = make(4);
  toVote(g);
  G.castVote(g, 'p0', 'p1'); G.castVote(g, 'p1', 'p0');
  G.castVote(g, 'p2', 'p1'); G.castVote(g, 'p3', 'p0');
  G.closeVote(g);
  assert.equal(g.phase, 'vote');
  assert.deepEqual([...g.candidates].sort(), ['p0', 'p1']);
  assert.throws(() => G.castVote(g, 'p0', 'p2'), G.GameError);
  G.castVote(g, 'p0', 'p1'); G.castVote(g, 'p1', 'p0');
  G.closeVote(g);
  assert.equal(g.phase, 'result');
  assert.equal(g.lastResult.eliminatedId, null);
  assert.equal(G.alivePlayers(g).length, 4);
});

test('sur mesure : maître du jeu exclu, questions et undercover conservés', () => {
  const settings = { source: 'custom' };
  assert.throws(() => make(4, settings), G.GameError);
  assert.throws(() => make(4, settings, { gm: { id: 'p0', name: 'x' } }), G.GameError);
  const g = make(4, settings, { gm: { id: 'mj', name: 'MJ' } });
  assert.equal(g.phase, 'writing');
  assert.throws(() => G.writeQuestions(g, { common: 'Qui ?', trap: 'qui ?' }), G.GameError);
  G.writeQuestions(g, { common: 'A ?', trap: 'B ?' });
  assert.equal(G.questionFor(g, 'mj'), null);
  toVote(g);
  G.eliminate(g, civilians(g)[0].id);
  const before = undercovers(g)[0].id;
  // Pas de nouvelle question sur mesure : le refus ne change rien à la partie.
  assert.throws(() => G.nextTurn(g, false), G.GameError);
  assert.equal(g.phase, 'result');
  assert.ok(g.lastResult);
  G.nextTurn(g, true);
  assert.equal(g.phase, 'designation');
  assert.deepEqual([g.question.common, g.question.trap], ['A ?', 'B ?']);
  assert.equal(undercovers(g)[0].id, before);
});

test('chrono : réglage borné et passage au vote à la fin du temps', () => {
  assert.equal(G.cleanSettings({}).debateSeconds, 120);
  assert.equal(G.cleanSettings({ debateSeconds: 0 }).debateSeconds, 0);
  assert.equal(G.cleanSettings({ debateSeconds: 90 }).debateSeconds, 90);
  for (const bad of [-15, 7, 315, '30', NaN]) assert.equal(G.cleanSettings({ debateSeconds: bad }).debateSeconds, 120);
  assert.equal(G.formatDuration(45), '45 s');
  assert.equal(G.formatDuration(75), '1 min 15');
  assert.equal(G.formatDuration(120), '2 min');

  const g = make(4);
  assert.throws(() => G.expireDebate(g), G.GameError);
  G.closeDesignation(g);
  G.expireDebate(g);
  assert.equal(g.phase, 'vote');
  assert.equal(g.timedOut, true);
  G.declareTie(g, ['p0', 'p1']);
  assert.equal(g.timedOut, false);
});

test('départ d’un joueur en cours de partie', () => {
  const g = make(5);
  const [x, y] = civilians(g);
  G.designate(g, y.id, x.id);
  G.removePlayer(g, x.id);
  assert.equal(g.designations[y.id], undefined);
  G.removePlayer(g, undercovers(g)[0].id);
  assert.equal(g.winner, 'joueurs');
});
