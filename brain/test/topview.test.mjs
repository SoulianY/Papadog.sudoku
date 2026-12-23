import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import { hidden, make, view } from '../src/games/topview.js';

const all = (check) => { for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 80; seed++) check(make(level, seeded(seed * 104729 + level)), level); };

test('위에서 보기: views from above, the front and the side', () => {
  const map = [[2, 0, 1], [0, 0, 3], [1, 0, 0]];
  assert.deepEqual(view(map, 'top'), [[1, 0, 1], [0, 0, 1], [1, 0, 0]]);
  assert.deepEqual(view(map, 'front'), [2, 0, 3]); // columns x = 0, 1, 2
  assert.deepEqual(view(map, 'side'), [1, 3, 2]); // rows y = 2, 1, 0
});

test('위에서 보기: level 1 asks from above, later levels ask all three sides', () => {
  const dirs = new Set();
  all((m, level) => { if (level === 1) assert.equal(m.dir, 'top'); else dirs.add(m.dir); });
  assert.deepEqual([...dirs].sort(), ['front', 'side', 'top']);
});

test('위에서 보기: side views fit the grid and are not empty', () => all((m) => {
  if (m.dir === 'top') return;
  for (const c of m.choices) {
    assert.equal(c.length, m.map.length);
    assert.ok(c.every((k) => k >= 0 && k <= m.max) && c.some(Boolean));
  }
}));

test('위에서 보기: a cube exactly behind a diagonal stack counts as hidden', () => {
  assert.ok(hidden([[2, 2, 2], [0, 1, 0], [1, 0, 2]])); // middle cube under the corner stack
  assert.ok(hidden([[1, 0, 0], [0, 2, 0], [0, 2, 1]])); // back corner cube behind the middle
  assert.ok(hidden([[2, 3, 2, 1], [0, 2, 1, 0], [2, 0, 2, 1], [0, 2, 0, 0]])); // (0,1) boxed in by the stacks to its right and front
  assert.ok(hidden([[0, 2], [2, 0]])); // a cube at (0,0) would hide between the two front stacks
  assert.ok(!hidden([[0, 0], [0, 1]])); // an empty tile behind one cube: a cube there would show
  assert.ok(!hidden([[1, 0], [0, 1]]));
  assert.ok(!hidden([[2, 2, 2], [0, 2, 0], [1, 0, 2]]));
});

test('위에서 보기: every model shows all of its columns, at every level and side', () => {
  const dirs = new Set();
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 300; seed++) {
    const m = make(level, seeded(seed * 7919 + level));
    dirs.add(m.dir);
    assert.ok(!hidden(m.map), JSON.stringify(m.map));
  }
  assert.equal(dirs.size, 3);
});
