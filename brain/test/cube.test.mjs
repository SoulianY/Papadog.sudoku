import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import { count, rotate } from '../src/iso.js';
import { make, model, same, unlike, CLEAR } from '../src/games/cube.js';

const rounds = [];
for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 200; seed++) rounds.push([level, make(level, seeded(seed * 7919 + level))]);

test('블록 세기: shape rounds come from level 4 on, about a third of the time', () => {
  assert.ok(rounds.every(([level, m]) => level >= 4 || m.kind === 'count'));
  const late = rounds.filter(([level]) => level >= 4), shapes = late.filter(([, m]) => m.kind === 'shape').length;
  assert.ok(shapes > late.length * 0.25 && shapes < late.length * 0.45);
});

test('블록 세기: exactly one of the four shapes is the model seen from another side', () => {
  for (const [, m] of rounds.filter(([, m]) => m.kind === 'shape')) {
    assert.equal(m.choices.length, 4);
    assert.deepEqual(m.choices.map((c, i) => same(m.map, c) && i).filter((x) => x !== false), [m.answer]);
    assert.notDeepEqual(m.choices[m.answer], m.map); // never shown facing the same way as the model
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) assert.ok(!same(m.choices[i], m.choices[j]));
    assert.ok(m.choices.every((c) => count(c) >= 3));
  }
});

test('블록 세기: same() sees quarter turns, not mirror images', () => {
  const m = [[2, 1, 0], [0, 1, 0], [0, 0, 0]];
  assert.ok(same(m, rotate(rotate(m))));
  assert.ok(!same(m, m.map((row) => [...row].reverse())));
});

test('블록 세기: the drawing has no pixel steps and only faces that touch the air', () => {
  const svg = model([[3, 0], [0, 0]], 30);
  assert.ok(!/crispEdges|steps\(/.test(svg));
  // one tower of three: three tops would mean hidden faces are drawn; only the top one is
  assert.equal((svg.match(/fill="#9af0ff"/g) || []).length, 1);
  for (const yaw of [-150, -60, 0, 45, 90, 200]) assert.match(model([[1, 2], [3, 1]], yaw), /^<svg viewBox="[-\d. ]+"/);
});

test('블록 세기: every wrong card looks clearly different from all four sides of the right shape', () => {
  for (const [, m] of rounds.filter(([, m]) => m.kind === 'shape')) {
    const sides = [m.map, rotate(m.map), rotate(rotate(m.map)), rotate(rotate(rotate(m.map)))];
    m.choices.forEach((c, i) => i === m.answer || sides.forEach((s) => assert.ok(unlike(s, c) >= CLEAR)));
  }
});

test('블록 세기: a block hidden behind others does not count as a visible difference', () => {
  const m = [[2, 2, 2], [2, 1, 2], [2, 2, 2]], hollow = [[2, 2, 2], [2, 0, 2], [2, 2, 2]];
  assert.ok(unlike(m, hollow) < CLEAR); // the sunk middle can't be seen past the rim on a card
  assert.ok(unlike(m, [[2, 2, 2], [2, 1, 2], [2, 2, 1]]) >= CLEAR); // the front corner can
  assert.equal(unlike(m, m), 0);
  // the reported case: make(10, seeded(11)) used to show a wrong card identical to the right one
  const r = make(10, seeded(11));
  if (r.kind === 'shape') r.choices.forEach((c, i) => i === r.answer || assert.ok(unlike(r.choices[r.answer], c) >= CLEAR));
});
