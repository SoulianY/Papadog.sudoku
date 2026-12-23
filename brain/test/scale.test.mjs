import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import { make } from '../src/games/scale.js';
import scale from '../src/games/scale.js';

const rounds = (fn) => { for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 80; seed++) fn(make(level, seeded(seed * 131 + level)), level); };

test('저울 추리: one floor per non-answer item, two to four floors', () => rounds((m) => {
  assert.equal(m.pairs.length, m.items.length - 1);
  assert.ok(m.pairs.length >= 2 && m.pairs.length <= 4);
  for (const [a, b] of m.pairs) assert.notEqual(m.weight[a], m.weight[b]);
}));

test('저울 추리: from level 5 the balances form a chain (A>B, B>C …)', () => rounds((m, level) => {
  if (level < 5) return;
  for (const [a, b] of m.pairs) assert.equal(Math.abs(m.weight[a] - m.weight[b]), 1);
  assert.equal(m.pairs.filter((p) => p.includes(m.answer)).length, 1);
}));

test('저울 추리: both questions come up once the level is high enough', () => {
  const asks = new Set();
  rounds((m, level) => level >= 4 && asks.add(m.ask));
  assert.deepEqual([...asks].sort(), ['heavy', 'light']);
});

test('저울 추리: the thumbnail is smooth vector art', () => {
  assert.doesNotMatch(scale.thumb, /crispEdges/);
});
