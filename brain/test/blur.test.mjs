import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import { SPRITES } from '../src/art.js';
import { make, STEPS, MODES, TILES, HINT_AT, initials } from '../src/games/blur.js';

const each = (check) => { for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 60; seed++) check(make(level, seeded(seed * 7919 + level)), level); };

test('흐림 탐정: every mode has the same steps and ends with the picture in plain view', () => {
  const plain = { blur: 0, zoom: 1, peek: 0 };
  for (const mode of MODES) {
    assert.equal(STEPS[mode].length, STEPS.blur.length, mode);
    assert.equal(STEPS[mode].at(-1), plain[mode], mode);
    assert.ok(HINT_AT > 0 && HINT_AT < STEPS[mode].length - 1);
  }
  assert.ok(STEPS.peek.every((n, i) => n <= TILES && (i === 0 || n < STEPS.peek[i - 1])));
});

test('흐림 탐정: all three modes come up, tiles open in a full order', () => {
  const seen = new Set();
  each((m) => {
    seen.add(m.mode);
    assert.deepEqual([...m.order].sort((a, b) => a - b), Array.from({ length: TILES }, (_, i) => i));
  });
  assert.deepEqual([...seen].sort(), [...MODES].sort());
});

test('흐림 탐정: the hint (initials) tells the answer apart from the other choices', () => {
  assert.equal(initials('토끼'), 'ㅌㄲ');
  assert.equal(initials('병아리'), 'ㅂㅇㄹ');
  each((m) => {
    const hints = m.choices.map((id) => initials(SPRITES[id].name));
    assert.equal(hints.filter((x) => x === initials(SPRITES[m.answer].name)).length, 1);
  });
});
