import { test } from 'node:test';
import assert from 'node:assert/strict';
import { outline, same, turn } from '../src/games/pieces.js';

test('조각 퍼즐: the built shape counts anywhere on the board, but not turned', () => {
  const L = [[0, 0], [0, 1], [1, 1]];
  assert.ok(same(L, L.map(([x, y]) => [x + 2, y + 1])));
  assert.ok(!same(L, turn(L)));
  assert.ok(!same(L, [[0, 0], [0, 1]]));
});

test('조각 퍼즐: a piece outline is one rounded path per boundary loop', () => {
  const corners = (d) => d.match(/Q/g).length;
  assert.equal(corners(outline([[0, 0]])), 4);
  assert.equal(corners(outline([[0, 0], [1, 0], [2, 0]])), 4);
  assert.equal(corners(outline([[0, 0], [0, 1], [1, 1]])), 6);
  const ring = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]];
  assert.equal(outline(ring).match(/Z/g).length, 2); // outer edge and the hole
});
