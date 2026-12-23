import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import drop, { make, reachable } from '../src/games/drop.js';

const all = () => Array.from({ length: 10 }, (_, i) => i + 1).flatMap((level) => Array.from({ length: 60 }, (_, s) => [level, make(level, seeded(s * 104729 + level))]));

test('블록 덜기: the board fits the layout (≤5 columns, ≤6 high) and the vector thumb has no pixel traces', () => {
  for (const [, m] of all()) {
    assert.ok(m.start.length <= 5 && m.start.every((c) => c.length <= 6));
    assert.equal(m.target.length, m.start.length);
  }
  assert.doesNotMatch(drop.thumb, /crispEdges/);
});

test('블록 덜기: removing the blocks outside one embedding, top first, always ends on the target', () => {
  for (const [level, m] of all()) {
    const cols = m.start.map((c) => [...c]);
    m.start.forEach((col, x) => {
      let j = 0;
      const gone = col.flatMap((c, y) => (c === m.target[x][j] ? (j++, []) : [y]));
      for (const y of gone.reverse()) { cols[x].splice(y, 1); assert.ok(reachable(cols[x], m.target[x]), `level ${level}`); }
    });
    assert.deepEqual(cols, m.target);
  }
});

test('블록 덜기: removing a block the target still needs is caught', () => {
  assert.equal(reachable([0, 1, 2], [0, 2]), true);
  assert.equal(reachable([0, 2], [0, 1]), false);
  assert.equal(reachable([1], [1, 1]), false);
});
