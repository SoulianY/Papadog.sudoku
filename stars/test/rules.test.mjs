import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clashes, solved, solve } from '../src/rules.js';
import { grade } from '../tools/logic.mjs';

// 5×5 example from the start screen; its answer is cells 1, 9, 12, 15, 23.
const sample = { size: 5, regions: '0000102211222223322244442' };
const answer = new Set([1, 9, 12, 15, 23]);

test('stars clash in a row, column or region, or when they touch (corners too)', () => {
  assert.deepEqual([...clashes(new Set([0, 3]), sample)].sort(), [0, 3], 'same row');
  assert.deepEqual([...clashes(new Set([0, 15]), sample)].sort(), [0, 15], 'same column');
  assert.deepEqual([...clashes(new Set([0, 7]), sample)].sort(), [0, 7], 'same region, not touching');
  assert.deepEqual([...clashes(new Set([6, 12]), sample)].sort(), [12, 6].sort(), 'diagonal touch');
  assert.equal(clashes(answer, sample).size, 0);
});

test('solved needs one star per row, column and region, none touching', () => {
  assert.ok(solved(answer, sample));
  assert.ok(!solved(new Set([1, 9, 12, 15]), sample));
  assert.deepEqual(solve(sample), { count: 1, first: [1, 9, 12, 15, 23] });
});

const stages = JSON.parse(readFileSync(new URL('../levels.json', import.meta.url)));

test('1000 stages, each with one answer, all different', () => {
  assert.equal(stages.length, 1000);
  assert.equal(new Set(stages.map((s) => s.regions)).size, 1000);
  for (const s of stages) {
    assert.equal(s.regions.length, s.size * s.size);
    assert.equal(solve(s).count, 1);
  }
});

test('every stage is reached by reasoning alone, as hard as its level says', () => {
  const RANGE = { 1: [5, 0, 0], 2: [6, 0, 0], 3: [7, 0, 1], 4: [8, 1, 2], 5: [9, 1, 3], 6: [9, 4, Infinity], 7: [10, 4, Infinity] };
  for (const s of stages) {
    const [size, low, high] = RANGE[s.level];
    const g = grade(s);
    assert.equal(s.size, size);
    assert.ok(g && g.further >= low && g.further <= high, `level ${s.level}: ${JSON.stringify(g)}`);
  }
});

test('base stages keep their mix per 10; 300 harder stages come after 100, denser toward the end', () => {
  const base = stages.filter((s) => s.level <= 5);
  assert.equal(base.length, 700);
  const mix = (from) => base.slice(from, from + 10).map((s) => s.level).sort().join('');
  assert.equal(mix(0), '1111122233');
  assert.equal(mix(210), '1112223344');
  assert.equal(mix(690), '3344455555');
  const hard = stages.map((s, i) => (s.level >= 6 ? i : -1)).filter((i) => i >= 0);
  assert.equal(hard.length, 300);
  assert.ok(hard[0] >= 100);
  const inRange = (a, b) => hard.filter((i) => i >= a && i < b).length;
  assert.ok(inRange(100, 300) < inRange(800, 1000));
});
