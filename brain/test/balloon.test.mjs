import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import { make } from '../src/games/balloon.js';

const each = (check) => { for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 60; seed++) check(make(level, seeded(seed * 104729 + level)), level); };

test('숫자 풍선: balloons in a column ride evenly spaced, every column has one', () => each((m) => {
  for (let c = 0; c < 3; c++) {
    const col = m.balloons.filter((b) => b.col === c).map((b) => b.phase).sort((a, b) => a - b);
    assert.ok(col.length >= 1 && col.length <= 2);
    if (col.length === 2) assert.ok(Math.abs(col[1] - col[0] - 0.5) < 1e-9);
  }
  for (const b of m.balloons) assert.ok(b.phase >= 0 && b.phase < 1 && b.size >= 54 && b.size <= 84);
  assert.ok(m.speeds.every((s) => s >= 0.8 && s <= 1.2));
}));

test('숫자 풍선: on trick rounds a smaller number never gets a smaller balloon', () => {
  let tricks = 0;
  each((m, level) => {
    if (!m.trick) return;
    tricks++;
    assert.ok(level >= 3);
    const bySize = [...m.balloons].sort((a, b) => a.v - b.v).map((b) => b.size);
    for (let k = 1; k < bySize.length; k++) assert.ok(bySize[k] <= bySize[k - 1]);
  });
  assert.ok(tricks > 100);
});
