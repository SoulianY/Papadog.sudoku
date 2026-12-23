import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beam } from '../src/games/dark.js';

test('손전등 숲: the beam edges touch the light circle', () => {
  for (const [tx, ty, lx, ly, r] of [[150, 380, 80, 120, 60], [20, 300, 290, 280, 44], [0, 0, 3, 4, 2]]) {
    for (const [x, y] of beam(tx, ty, lx, ly, r)) {
      assert.ok(Math.abs(Math.hypot(x - lx, y - ly) - r) < 1e-9); // on the circle
      assert.ok(Math.abs((x - tx) * (x - lx) + (y - ty) * (y - ly)) < 1e-6); // tangent: edge ⟂ radius
    }
  }
  assert.equal(beam(100, 100, 110, 100, 40), null); // lens inside the light: no beam
});
