import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import { SPRITES } from '../src/art.js';
import { make, STEPS, MODES, TILES, HINT_AT, initial } from '../src/games/blur.js';

const each = (check) => { for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 60; seed++) check(make(level, seeded(seed * 7919 + level)), level); };

test('흐림 탐정: every mode has the same steps and ends with the picture in plain view', () => {
  const plain = { mosaic: 0, zoom: 1, peek: 0 };
  for (const mode of MODES) {
    assert.equal(STEPS[mode].length, STEPS.mosaic.length, mode);
    assert.equal(STEPS[mode].at(-1), plain[mode], mode);
  }
  assert.ok(HINT_AT > 0 && HINT_AT === STEPS.mosaic.length - 2); // one bonus step left
});

test('흐림 탐정: the first look does not give the answer away', () => {
  assert.ok(STEPS.mosaic[0] <= 4, 'mosaic starts at a few cells across');
  assert.ok(STEPS.mosaic.slice(0, -1).every((n, i) => i === 0 || n > STEPS.mosaic[i - 1]), 'mosaic sharpens every step');
  assert.ok(STEPS.zoom[0] >= 7, 'zoom starts at 7×');
  assert.ok(STEPS.zoom.every((z, i) => i === 0 || z < STEPS.zoom[i - 1]));
  assert.equal(STEPS.peek[0], TILES, 'every tile covers the picture at first');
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

test('흐림 탐정: the hint is only the first consonant, and it does not always settle the answer', () => {
  assert.equal(initial('토끼'), 'ㅌ');
  assert.equal(initial('비둘기'), 'ㅂ');
  let shared = 0;
  each((m) => {
    const hint = initial(SPRITES[m.answer].name);
    assert.equal(hint.length, 1);
    if (m.choices.filter((id) => initial(SPRITES[id].name) === hint).length > 1) shared++;
  });
  assert.ok(shared > 0, 'some rounds leave more than one choice matching the hint');
});
