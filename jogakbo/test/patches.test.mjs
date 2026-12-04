import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fits, union, stretch, resized, patchOk, solved, countSolutions, answer as answerOf } from '../src/patches.js';
import { logicRounds } from '../tools/logic.mjs';

const stages = JSON.parse(readFileSync(new URL('../levels.json', import.meta.url)));

// 3×3: a wide 3-cell strip on top, a 2×2 square below-left, a tall 2-cell strip below-right.
const clues = [[1, 'W', 3], [3, 'S', 4], [8, 'T', 0]];
const answer = [{ r: 0, c: 0, h: 1, w: 3 }, { r: 1, c: 0, h: 2, w: 2 }, { r: 1, c: 2, h: 2, w: 1 }];

test('a clue fixes the shape and, when it shows one, the area', () => {
  assert.ok(fits([0, 'W', 3], { h: 1, w: 3 }));
  assert.ok(!fits([0, 'W', 3], { h: 3, w: 1 }));
  assert.ok(fits([0, 'S', 0], { h: 2, w: 2 }));
  assert.ok(!fits([0, 'S', 0], { h: 1, w: 2 }));
  assert.ok(fits([0, 'A', 0], { h: 2, w: 5 }));
  assert.ok(!fits([0, 'A', 6], { h: 2, w: 2 }));
});

test('a stroke covers every cell it passed over and stops at other patches', () => {
  const cell = (r, c) => ({ r, c, h: 1, w: 1 });
  // Rubbing from (1,1) out to (0,2) and back to (2,0): one patch around all of it.
  const swept = [cell(0, 2), cell(2, 0)].reduce(union, cell(1, 1));
  assert.deepEqual(swept, { r: 0, c: 0, h: 3, w: 3 });
  assert.deepEqual(stretch(cell(1, 1), swept, []), swept);
  // A patch on the right column: the stroke grows only up to its edge.
  assert.deepEqual(stretch(cell(1, 1), swept, [{ r: 0, c: 2, h: 3, w: 1 }]), { r: 0, c: 0, h: 3, w: 2 });
  // Growing an existing 2×1 patch downward past a single taken cell keeps the widest free rectangle.
  assert.deepEqual(stretch({ r: 0, c: 0, h: 1, w: 2 }, { r: 0, c: 0, h: 3, w: 2 }, [cell(2, 1)]), { r: 0, c: 0, h: 2, w: 2 });
});

test('the board is solved only when every cell is covered once by right patches', () => {
  assert.ok(solved(answer, clues, 3));
  assert.ok(!solved(answer.slice(0, 2), clues, 3));
  assert.ok(!patchOk({ r: 0, c: 0, h: 2, w: 3 }, clues, 3), 'two clues in one patch');
  assert.ok(!patchOk({ r: 1, c: 2, h: 1, w: 1 }, clues, 3), 'no clue in the patch');
  assert.equal(countSolutions(clues, 3), 1);
  assert.equal(countSolutions([[0, 'A', 0], [8, 'A', 0]], 3), 2);
});

test('dragging from a patch moves the nearer edge: out grows, in shrinks, past the far edge grows', () => {
  const p = { r: 1, c: 1, h: 3, w: 3 };
  // bottom-right corner cell dragged out and in
  assert.deepEqual(resized(p, { r: 3, c: 3 }, { r: 4, c: 4 }).rect, { r: 1, c: 1, h: 4, w: 4 });
  assert.deepEqual(resized(p, { r: 3, c: 3 }, { r: 2, c: 2 }).rect, { r: 1, c: 1, h: 2, w: 2 });
  // top edge (middle column) dragged down: only the height changes
  assert.deepEqual(resized(p, { r: 1, c: 2 }, { r: 2, c: 2 }).rect, { r: 2, c: 1, h: 2, w: 3 });
  // the middle cell follows the drag's direction; a one-cell-wide patch grows either way
  assert.deepEqual(resized(p, { r: 2, c: 2 }, { r: 2, c: 0 }).rect, { r: 1, c: 0, h: 3, w: 4 });
  assert.deepEqual(resized({ r: 0, c: 2, h: 1, w: 1 }, { r: 0, c: 2 }, { r: 0, c: 0 }).rect, { r: 0, c: 0, h: 1, w: 3 });
  // the left edge dragged past the right edge grows the whole patch to the right
  assert.deepEqual(resized(p, { r: 2, c: 1 }, { r: 2, c: 5 }).rect, { r: 1, c: 1, h: 3, w: 5 });
  // the kept cell is in the patch and in the new rectangle
  assert.deepEqual(resized(p, { r: 3, c: 3 }, { r: 2, c: 2 }).keep, { r: 1, c: 1, h: 1, w: 1 });
});

test('all 1500 stages have exactly one answer', () => {
  assert.equal(stages.length, 1500);
  for (const { size, clues: c } of stages) assert.equal(countSolutions(c, size, 2, 1e7), 1);
});

test('from stage 101 no patch in the answer is a single cell', () => {
  stages.slice(100).forEach(({ size, clues: c }, i) => {
    assert.ok(answerOf(c, size).every((cells) => cells.length > 1), `stage ${i + 101}`);
  });
});

test('base stages keep their mix per 10; 500 harder stages come after 100, denser toward the end', () => {
  const base = stages.filter((s) => s.level <= 5);
  assert.equal(base.length, 1000);
  const mix = (from) => base.slice(from, from + 10).map((s) => s.level).sort().join('');
  assert.equal(mix(0), '1111122233');
  assert.equal(mix(300), '1112223344');
  assert.equal(mix(990), '3344455555');
  const hard = stages.map((s, i) => (s.level >= 6 ? i : -1)).filter((i) => i >= 0);
  assert.equal(hard.length, 500);
  assert.ok(hard[0] >= 100);
  const inRange = (a, b) => hard.filter((i) => i >= a && i < b).length;
  assert.ok(inRange(100, 400) < inRange(1200, 1500));
  const SIZE = { 1: 5, 2: 6, 3: 7, 4: 8, 5: 9, 6: 9, 7: 10 };
  for (const s of stages) assert.equal(s.size, SIZE[s.level]);
});

test('level 6 needs a long chain of plain deductions, level 7 more than plain deductions', () => {
  for (const { level, size, clues: c } of stages) {
    if (level === 6) assert.ok(logicRounds(c, size) >= 9);
    if (level === 7) assert.equal(logicRounds(c, size), 0);
  }
});

test('patches that touch in the answer get different fabrics', async () => {
  const { tones } = await import('../src/patches.js');
  for (const { size, clues: c } of stages) {
    const t = tones(c, size);
    assert.ok(t.every((x) => x >= 0 && x < 8));
  }
  assert.notEqual(tones(clues, 3)[0], tones(clues, 3)[1]);
});
