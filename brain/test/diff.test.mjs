import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import { make, hitAt, SLOTS, W } from '../src/games/diff.js';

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

test('틀린 곳 찾기: taps on unchanged spots far from any difference miss', () => each((m) => {
  for (let i = 0; i < SLOTS.length; i++) {
    if (m.diffs.includes(i)) continue;
    const far = m.diffs.every((j) => Math.hypot(SLOTS[i].x - SLOTS[j].x, SLOTS[i].y - SLOTS[j].y) > SLOTS[j].r + 4);
    if (far) assert.equal(hitAt(m, m.flip ? W - SLOTS[i].x : SLOTS[i].x, SLOTS[i].y), -1);
  }
}));
