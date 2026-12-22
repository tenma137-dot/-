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
