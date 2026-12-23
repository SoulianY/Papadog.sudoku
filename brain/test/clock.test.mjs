import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import { make, mod, swing, face } from '../src/games/clock.js';

test('시계 셈: the answer is the start moved by the delta, reachable in 5-minute notches', () => {
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 60; seed++) {
    const m = make(level, seeded(seed * 7919 + level));
    assert.equal(m.answer, mod(m.start + (m.back ? -m.delta : m.delta)));
    assert.ok(m.answer >= 0 && m.answer < 720);
    assert.equal(m.start % 5, 0);
    assert.equal(m.delta % 5, 0);
    assert.ok(m.delta >= 10 && m.delta <= (level < 3 ? 30 : level < 6 ? 90 : 180));
    if (level < 6) assert.equal(m.back, false);
  }
});

test('시계 셈: turning sums the short way round, also across 12', () => {
  assert.equal(swing(350, 10), 20);
  assert.equal(swing(10, 350), -20);
  assert.equal(swing(-170, 170), -20);
  assert.equal(swing(0, 180), 180);
  assert.equal(swing(90, 90), 0);
  // a full turn of the dial in 30° notches is an hour
  let sum = 0;
  for (let a = 0; a < 360; a += 30) sum += swing(a, a + 30);
  assert.equal(Math.round(sum / 30) * 5, 60);
});

test('시계 셈: the face is smooth vector art', () => {
  const svg = face(130);
  assert.ok(!svg.includes('crispEdges'));
  assert.match(svg, /rotate\(65deg\)/); // hour hand at 2:10
  assert.match(svg, /rotate\(780deg\)/); // minute hand at 10 (2 turns + 60°)
});
