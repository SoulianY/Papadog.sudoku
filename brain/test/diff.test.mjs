import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import { make, hitAt, SLOTS, W, PAD } from '../src/games/diff.js';

function each(check) {
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 60; seed++) check(make(level, seeded(seed * 7919 + level)), level);
}

test('틀린 곳 찾기: every slot holds one of its own drawings, 2–5 differences growing with level', () => each((m, level) => {
  m.a.forEach((v, i) => assert.ok(SLOTS[i].opts.includes(v) && SLOTS[i].opts.includes(m.b[i])));
  assert.equal(m.diffs.length, Math.min(5, 2 + Math.floor(level / 3)));
  assert.equal(new Set(m.diffs).size, m.diffs.length);
}));

test('틀린 곳 찾기: tapping each difference finds it, in either orientation; re-taps prefer what is left', () => each((m) => {
  const px = (i) => (m.flip ? W - SLOTS[i].x : SLOTS[i].x);
  const found = new Set();
  for (const i of m.diffs) {
    assert.equal(hitAt(m, px(i), SLOTS[i].y, found), i);
    found.add(i);
  }
  for (const i of m.diffs) assert.equal(hitAt(m, px(i), SLOTS[i].y, found), i);
}));

test('틀린 곳 찾기: a tap anywhere in a slot area finds its difference, in either orientation', () => {
  SLOTS.forEach(({ x, y, box: [l, t, r, b] }, i) => {
    for (const flip of [false, true]) for (let u = 0; u <= 8; u++) for (let v = 0; v <= 8; v++) {
      const px = x + l + ((r - l) * u) / 8, py = y + t + ((b - t) * v) / 8;
      assert.equal(hitAt({ diffs: [i], flip }, flip ? W - px : px, py), i);
    }
  });
});

test('틀린 곳 찾기: every area is at least 48 units across with its reach', () => {
  for (const { box: [l, t, r, b] } of SLOTS) assert.ok(r - l + 2 * PAD >= 48 && b - t + 2 * PAD >= 48);
});

test('틀린 곳 찾기: taps on unchanged spots outside every difference area miss', () => each((m) => {
  const inside = (j, x, y) => { const s = SLOTS[j]; return x >= s.x + s.box[0] - PAD && x <= s.x + s.box[2] + PAD && y >= s.y + s.box[1] - PAD && y <= s.y + s.box[3] + PAD; };
  for (let i = 0; i < SLOTS.length; i++) {
    if (m.diffs.includes(i) || m.diffs.some((j) => inside(j, SLOTS[i].x, SLOTS[i].y))) continue;
    assert.equal(hitAt(m, m.flip ? W - SLOTS[i].x : SLOTS[i].x, SLOTS[i].y), -1);
  }
}));
