import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import { make } from '../src/games/balls.js';

const each = (check) => { for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 60; seed++) check(make(level, seeded(seed * 104729 + level)), level); };

test('빨간 공 파란 공: counts match the balls, the gap is small and shrinks at high levels', () => each((m, level) => {
  assert.equal(m.red, m.seq.filter((c) => c === 'r').length);
  assert.equal(m.blue, m.seq.filter((c) => c === 'b').length);
  const gap = Math.abs(m.red - m.blue);
  assert.ok(gap <= (level > 6 ? 2 : 3));
  assert.equal(m.answer, gap === 0 ? '=' : m.red > m.blue ? 'r' : 'b');
}));

// The box is the pour's full 170px width (3px frame each side) and at least 90px tall; balls are 21px.
test('빨간 공 파란 공: every ball has its own place inside the box, piled from the bottom', () => each((m) => {
  assert.equal(m.slots.length, m.seq.length);
  for (const [x, y] of m.slots) assert.ok(Math.abs(x) + 10.5 <= 82 && y - 10.5 >= 6 && y + 10.5 <= 88, `${x},${y}`);
  for (let i = 0; i < m.slots.length; i++) for (let j = 0; j < i; j++) {
    const [a, b] = [m.slots[i], m.slots[j]];
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 20.9);
    assert.ok(a[1] >= b[1] - 1e-9); // a later ball never sits below an earlier one
  }
}));
