import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fits, union, stretch, patchOk, solved, countSolutions } from '../src/patches.js';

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

test('all 1000 stages have exactly one answer', () => {
  const stages = JSON.parse(readFileSync(new URL('../levels.json', import.meta.url)));
  assert.equal(stages.length, 1000);
  for (const { size, clues: c } of stages) assert.equal(countSolutions(c, size, 2, 1e7), 1);
});

test('difficulty mix per 10 stages: easy early, hard late', () => {
  const stages = JSON.parse(readFileSync(new URL('../levels.json', import.meta.url)));
  const mix = (from) => stages.slice(from, from + 10).map((s) => s.level).sort().join('');
  assert.equal(mix(0), '1111122233');
  assert.equal(mix(300), '1112223344');
  assert.equal(mix(990), '3344455555');
  for (const s of stages) assert.equal(s.size, s.level + 4);
});

test('patches that touch in the answer get different fabrics', async () => {
  const { tones } = await import('../src/patches.js');
  const stages = JSON.parse(readFileSync(new URL('../levels.json', import.meta.url)));
  for (const { size, clues: c } of stages) {
    const t = tones(c, size);
    assert.ok(t.every((x) => x >= 0 && x < 8));
  }
  assert.notEqual(tones(clues, 3)[0], tones(clues, 3)[1]);
});
