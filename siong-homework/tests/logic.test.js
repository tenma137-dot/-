const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/logic.js');

const dayWith = (hw, decoys = [], difficulty = 'normal') => ({
  difficulty, decoys,
  homework: { english: { done: true }, math: { done: true }, homerun: { done: true }, reading: { done: true }, ...hw },
});
const signals = (d, p) => L.investigate(d, p).map(c => c.signal);

// ---- Task 1 ----
test('createRng is deterministic', () => {
  const a = L.createRng(7), b = L.createRng(7);
  assert.deepStrictEqual([a(), a(), a()], [b(), b(), b()]);
});

test('generateDay covers all 4 homework with valid shape', () => {
  const rng = L.createRng(1);
  for (let i = 0; i < 500; i++) {
    const d = L.generateDay(rng, 'normal');
    assert.deepStrictEqual(Object.keys(d.homework), ['english', 'math', 'homerun', 'reading']);
    for (const h of Object.values(d.homework)) {
      if (h.done) continue;
      const r = L.REASONS.find(x => x.id === h.reason);
      assert.ok(r);
      assert.ok(r.topics.length ? r.topics.includes(h.topic) : h.topic === null);
    }
  }
});

test('doneCount distribution avoids extremes', () => {
  const rng = L.createRng(2), counts = [0, 0, 0, 0, 0];
  for (let i = 0; i < 4000; i++) counts[L.doneCount(L.generateDay(rng, 'easy'))]++;
  assert.ok(counts[0] / 4000 < 0.08 && counts[4] / 4000 < 0.15);
  assert.ok(counts[2] > counts[0] && counts[2] > counts[4]);
});

// ---- Task 2 ----
test('desk shows hard-math trace', () => {
  assert.ok(signals(dayWith({ math: { done: false, reason: 'hard', topic: null } }), 'desk').includes('math:not-done:hard'));
});

test('entrance reveals friend reason', () => {
  assert.ok(signals(dayWith({ reading: { done: false, reason: 'friend', topic: '축구' } }), 'entrance').includes('friend'));
  assert.ok(signals(dayWith({}), 'entrance').includes('entrance:clean'));
});

test('easy has no decoys; hard decoys are eligible and resolvable', () => {
  const rng = L.createRng(3);
  for (let i = 0; i < 300; i++) assert.strictEqual(L.generateDay(rng, 'easy').decoys.length, 0);
  let seen = 0;
  for (let i = 0; i < 300; i++) {
    const d = L.generateDay(rng, 'hard');
    assert.ok(d.decoys.length <= 2);
    seen += d.decoys.length;
    for (const id of d.decoys) {
      const dec = L.DECOYS.find(x => x.id === id);
      assert.ok(dec.eligible(d));
      assert.ok(signals(d, dec.misleadPlace).includes('decoy:' + id));
      assert.ok(signals(d, dec.resolvePlace).includes('resolve:' + id));
    }
  }
  assert.ok(seen > 0);
});

test('every place yields non-empty clue text', () => {
  const rng = L.createRng(4);
  for (let i = 0; i < 200; i++) {
    const d = L.generateDay(rng, 'hard');
    for (const p of L.PLACES.filter(p => p.id !== 'ask')) {
      const clues = L.investigate(d, p.id);
      assert.ok(clues.length > 0);
      for (const c of clues) assert.ok(c.text.length > 0);
    }
  }
});

// ---- Task 3 ----
test('easy: not-done always shows a tell', () => {
  const rng = L.createRng(5);
  const d = dayWith({ homerun: { done: false, reason: 'friend', topic: '축구' }, math: { done: false, reason: 'hard', topic: null } }, [], 'easy');
  for (let i = 0; i < 100; i++) {
    const a = L.askSiong(d, 'homerun', rng);
    assert.strictEqual(a.kind, 'ramble');
    assert.ok(a.answer.includes('축구'));
    assert.strictEqual(L.askSiong(d, 'math', rng).kind, 'offtopic');
    assert.strictEqual(L.askSiong(d, 'english', rng).kind, 'concrete');
  }
});

test('hard: bluffs and happy rambles both occur', () => {
  const rng = L.createRng(6), kinds = new Set();
  const d = dayWith({ homerun: { done: false, reason: 'phone', topic: '게임' } }, [], 'hard');
  for (let i = 0; i < 300; i++) {
    kinds.add(L.askSiong(d, 'homerun', rng).kind);
    kinds.add(L.askSiong(d, 'english', rng).kind);
  }
  for (const k of ['bluff', 'ramble', 'concrete', 'concrete+ramble']) assert.ok(kinds.has(k), k);
});

test('answers vary between asks', () => {
  const rng = L.createRng(8), d = dayWith({}, [], 'easy');
  assert.ok(new Set(Array.from({ length: 30 }, () => L.askSiong(d, 'math', rng).answer)).size >= 2);
});

test('no scolding words in any answer', () => {
  const rng = L.createRng(9);
  for (let i = 0; i < 300; i++) {
    const d = L.generateDay(rng, 'hard');
    for (const h of L.HOMEWORK) {
      const a = L.askSiong(d, h.id, rng);
      assert.ok(a.question.length > 0 && a.answer.length > 0);
      for (const w of ['게으', '혼나', '혼날', '나쁜']) assert.ok(!a.answer.includes(w));
    }
  }
});

// ---- Task 4 ----
test('scoreGuess max 8 and reason only counts when truly not done', () => {
  const d = dayWith({ math: { done: false, reason: 'hard', topic: null }, reading: { done: false, reason: 'friend', topic: '축구' } });
  const perfect = { english: { done: true }, math: { done: false, reason: 'hard' }, homerun: { done: true }, reading: { done: false, reason: 'friend' } };
  assert.strictEqual(L.scoreGuess(d, perfect).total, 6);
  assert.strictEqual(L.scoreGuess(d, { ...perfect, reading: { done: false, reason: 'music' } }).total, 5);
  const allNot = Object.fromEntries(L.HOMEWORK.map(h => [h.id, { done: false, reason: 'phone' }]));
  assert.strictEqual(L.scoreGuess(dayWith({}), allNot).total, 0);
  const allMissed = Object.fromEntries(L.HOMEWORK.map(h => [h.id, { done: false, reason: 'music', topic: '노래' }]));
  const res = L.scoreGuess(dayWith(allMissed), Object.fromEntries(L.HOMEWORK.map(h => [h.id, { done: false, reason: 'music' }])));
  assert.strictEqual(res.total, 8);
  assert.deepStrictEqual(res.perHomework.math, { doneCorrect: true, reasonCorrect: true });
});

test('rankPlayers shares rank on ties', () => {
  assert.deepStrictEqual(
    L.rankPlayers([{ name: '아빠', score: 5 }, { name: '엄마', score: 7 }, { name: '누나', score: 7 }]).map(p => [p.name, p.rank]),
    [['엄마', 1], ['누나', 1], ['아빠', 3]]);
});

// ---- Final review fix: difficulty delivers its promised decoy count ----
test('normal almost always gets 1 decoy, hard almost always gets 2', () => {
  const rng = L.createRng(11), N = 4000;
  let normal1 = 0, hard2 = 0;
  for (let i = 0; i < N; i++) {
    if (L.generateDay(rng, 'normal').decoys.length === 1) normal1++;
    if (L.generateDay(rng, 'hard').decoys.length === 2) hard2++;
  }
  assert.ok(normal1 / N >= 0.95, `normal 1-decoy rate ${normal1 / N}`);
  assert.ok(hard2 / N >= 0.85, `hard 2-decoy rate ${hard2 / N}`);
});
