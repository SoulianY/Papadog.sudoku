import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHIFT, make } from '../src/games/hammer.js';
import { seeded } from '../src/rand.js';

test('덧셈 망치: the tower zigzags — every floor leans the other way from the one below', () => {
  let most = 0;
  for (let level = 1; level <= 10; level++) most = Math.max(most, make(level, seeded(level)).nums.length);
  assert.ok(SHIFT.length >= most);
  for (let i = 1; i < SHIFT.length; i++) assert.ok(Math.sign(SHIFT[i]) === -Math.sign(SHIFT[i - 1]), `floor ${i}`);
  // Small enough that the tower and the hammer beside it still fit a 320px screen.
  for (const x of SHIFT) assert.ok(x !== 0 && Math.abs(x) <= 10);
});
