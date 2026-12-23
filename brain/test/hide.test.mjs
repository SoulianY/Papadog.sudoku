import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import { ANIMALS } from '../src/art.js';
import { make } from '../src/games/hide.js';

const each = (check) => { for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 60; seed++) check(make(level, seeded(seed * 7919 + level)), level); };

test('카드 속 동물: 2×3 board at the start, 2×4 later', () => each((m, level) => {
  assert.equal(m.cols, level < 3 ? 3 : 4);
  assert.equal(m.cards.length, 2 * m.cols);
}));
test('카드 속 동물: different animals on every card, the asked one among them', () => each((m) => {
  assert.equal(new Set(m.cards).size, m.cards.length);
  assert.ok(m.cards.every((c) => ANIMALS.includes(c)));
  assert.ok(m.cards.includes(m.target));
}));
test('카드 속 동물: less time to look as the level rises', () => {
  const t = Array.from({ length: 10 }, (_, i) => make(i + 1, seeded(1)).show);
  assert.ok(t.every((x, i) => i === 0 || x <= t[i - 1]) && t[9] >= 900);
});
