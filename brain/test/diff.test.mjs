import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import { make, hitAt, cellBox, reach, PAD, MIN } from '../src/games/diff.js';

const SIZES = [30, 37, 42, 48, 56, 64]; // cell px: small phones with the 5×4 grid up to the widest cells
function each(check) {
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 40; seed++) check(make(level, seeded(seed * 7919 + level)), level);
}
const centre = (m, i, cs) => { const [l, t, r, b] = cellBox(m, i, cs); return [(l + r) / 2, (t + b) / 2]; };

test('틀린 곳 찾기: every tap area is at least 48px across with its reach, never less than 6px beyond the cell', () => {
  for (const cs of SIZES) { assert.ok(cs + 2 * reach(cs) >= MIN); assert.ok(reach(cs) >= PAD); }
});

test('틀린 곳 찾기: a tap anywhere on a changed cell (its picture moves with it) finds that difference', () => each((m) => {
  for (const cs of SIZES) for (const i of m.diffs) {
    const [l, t, r, b] = cellBox(m, i, cs);
    for (let u = 0; u <= 6; u++) for (let v = 0; v <= 6; v++) {
      const x = l + ((r - l) * u) / 6, y = t + ((b - t) * v) / 6;
      const hit = hitAt(m, x, y, cs);
      assert.ok(m.diffs.includes(hit));
      if (u > 0 && u < 6 && v > 0 && v < 6) assert.equal(hit, i); // inside, not on a shared edge
    }
    // and just short of the reach around it
    const [cx, cy] = centre(m, i, cs), p = reach(cs) - 0.5;
    assert.ok(hitAt(m, l - p, cy, cs) >= 0 && hitAt(m, r + p, cy, cs) >= 0 && hitAt(m, cx, t - p, cs) >= 0 && hitAt(m, cx, b + p, cs) >= 0);
  }
}));

test('틀린 곳 찾기: re-taps prefer a difference not found yet', () => each((m) => {
  const cs = 40, found = new Set();
  for (const i of m.diffs) { const [x, y] = centre(m, i, cs); assert.equal(hitAt(m, x, y, cs, found), i); found.add(i); }
  for (const i of m.diffs) { const [x, y] = centre(m, i, cs); assert.equal(hitAt(m, x, y, cs, found), i); }
}));

test('틀린 곳 찾기: taps on unchanged cells away from every difference area miss', () => each((m) => {
  for (const cs of SIZES) {
    const pad = reach(cs);
    const near = (j, x, y) => { const [l, t, r, b] = cellBox(m, j, cs); return x >= l - pad && x <= r + pad && y >= t - pad && y <= b + pad; };
    for (let i = 0; i < m.a.length; i++) {
      const [x, y] = centre(m, i, cs);
      if (m.diffs.includes(i) || m.diffs.some((j) => near(j, x, y))) continue;
      assert.equal(hitAt(m, x, y, cs), -1);
    }
  }
}));
