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
