import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import { make, hitAt, cellBox, picBox, picSize, reach, PAD, MIN } from '../src/games/diff.js';

const SIZES = [24, 30, 33, 36, 37, 42, 48, 56, 64]; // cell px: small phones with the 5×4 grid up to the widest cells
const PIC_SIZES = [24, 33, 36, 48, 64];
function each(check) {
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 40; seed++) check(make(level, seeded(seed * 7919 + level)), level);
}
const picAt = (m, x, y, cs) => m.a.findIndex((id, i) => {
  if (id == null && m.b[i] == null) return false;
  const [l, t, r, b] = picBox(m, i, cs);
  return x >= l && x <= r && y >= t && y <= b;
});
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
    // (unless that spot is another cell's picture: then it is that cell)
    for (const [x, y] of [[l - p, cy], [r + p, cy], [cx, t - p], [cx, b + p]]) {
      const j = picAt(m, x, y, cs), hit = hitAt(m, x, y, cs);
      if (j < 0) assert.ok(m.diffs.includes(hit));
      else assert.equal(hit, m.diffs.includes(j) ? j : -1);
    }
  }
}));

test('틀린 곳 찾기: re-taps prefer a difference not found yet', () => each((m) => {
  const cs = 40, found = new Set();
  for (const i of m.diffs) { const [x, y] = centre(m, i, cs); assert.equal(hitAt(m, x, y, cs, found), i); found.add(i); }
  for (const i of m.diffs) { const [x, y] = centre(m, i, cs); assert.equal(hitAt(m, x, y, cs, found), i); }
}));

test('틀린 곳 찾기: a tap on an unchanged cell with no picture misses unless a difference area reaches it', () => each((m) => {
  for (const cs of SIZES) {
    const pad = reach(cs);
    const near = (j, x, y) => { const [l, t, r, b] = cellBox(m, j, cs); return Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - b)) <= pad; };
    for (let i = 0; i < m.a.length; i++) {
      if (m.diffs.includes(i)) continue;
      const [x, y] = centre(m, i, cs), hit = hitAt(m, x, y, cs);
      if (m.a[i]) assert.equal(hit, -1);
      else if (m.diffs.some((j) => near(j, x, y))) assert.ok(m.diffs.includes(hit));
      else assert.equal(hit, -1);
    }
  }
}));

// every point of a picture box, on a grid of about 1px
function picPoints(m, i, cs, f) {
  const [l, t, r, b] = picBox(m, i, cs), n = picSize(cs);
  const at = (lo, hi, u) => (u === n ? hi : lo + ((hi - lo) * u) / n);
  for (let u = 0; u <= n; u++) for (let v = 0; v <= n; v++) f(at(l, r, u), at(t, b, v));
}

test('틀린 곳 찾기: a tap anywhere on the picture of an unchanged cell is wrong, even next to a difference', () => each((m) => {
  for (const cs of PIC_SIZES) for (let i = 0; i < m.a.length; i++) {
    if (m.diffs.includes(i) || !m.a[i]) continue;
    picPoints(m, i, cs, (x, y) => assert.equal(hitAt(m, x, y, cs), -1, `cs ${cs} cell ${i} (${x}, ${y})`));
  }
}));

test('틀린 곳 찾기: a tap anywhere on the picture of a difference finds it, found or not', () => each((m) => {
  for (const cs of PIC_SIZES) for (const i of m.diffs) {
    const found = new Set(m.diffs.filter((j) => j !== i));
    picPoints(m, i, cs, (x, y) => { assert.equal(hitAt(m, x, y, cs), i); assert.equal(hitAt(m, x, y, cs, found), i); });
  }
}));
