import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import mole, { make } from '../src/games/mole.js';

test('두더지 짝꿍: distinct decoys, more look-alikes and faster moles as the level rises', () => {
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 60; seed++) {
    const m = make(level, seeded(seed * 31 + level));
    assert.ok(m.decoys.length >= 2 && new Set(m.decoys).size === m.decoys.length);
    assert.ok(!m.decoys.includes(m.target));
    assert.ok(m.up >= 650 && m.gap >= 330 && m.up > m.gap);
  }
  assert.ok(make(10, seeded(1)).up < make(1, seeded(1)).up);
});

test('두더지 짝꿍: smooth vector thumbnail, no pixel steps', () => {
  assert.match(mole.thumb, /^<svg viewBox="0 0 100 100">/);
  assert.doesNotMatch(mole.thumb, /crispEdges/);
});
