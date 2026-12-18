import { test } from 'node:test';
import assert from 'node:assert/strict';
import { W, GAP, BLINK_ON, newGame, jump, update, platformAt, difficulty, visible, surface } from '../src/engine.js';

const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const run = (s, seconds) => { for (let i = 0; i < seconds * 120; i++) update(s, 1 / 120); };
// Freeze the next platform right above (or away from) the player so a jump's outcome is certain.
const aim = (s, dx, kind = 'move') => Object.assign(platformAt(s, s.floor + 1), { x: s.player.x + dx, v: 0, kind });

test('a jump onto the platform above climbs one floor and adds a platform on top', () => {
  const s = newGame(seeded());
  const highest = Math.max(...s.platforms.map((p) => p.n));
  aim(s, 0);
  assert.equal(jump(s), true);
  assert.equal(jump(s), false); // no jumping in mid-air
  run(s, 1);
  assert.equal(s.floor, 1);
  assert.equal(s.player.mode, 'stand');
  assert.equal(s.player.y, GAP);
  assert.equal(Math.max(...s.platforms.map((p) => p.n)), highest + 1);
  assert.ok(!s.platforms.some((p) => p.n < 0));
});

test('the platform you stand on stays put while the ones above slide', () => {
  const s = newGame(seeded(5));
  const above = platformAt(s, 2).x;
  aim(s, 0);
  jump(s);
  run(s, 1);
  const here = platformAt(s, 1).x;
  run(s, 0.5);
  assert.equal(platformAt(s, 1).x, here);
  assert.notEqual(platformAt(s, 2).x, above);
  for (const p of s.platforms) assert.ok(p.x - p.w / 2 >= 0 && p.x + p.w / 2 <= W);
});

test('missing the platform above means falling and game over', () => {
  const s = newGame(seeded());
  aim(s, 150);
  platformAt(s, 1).w = 60;
  jump(s);
  run(s, 2);
  assert.equal(s.over, true);
  assert.equal(s.floor, 0);
});

test('you stand on the curved surface: lower near the edge, and past it you fall', () => {
  const s = newGame(seeded());
  const p = aim(s, 30);
  p.w = 100;
  jump(s);
  run(s, 1);
  assert.equal(s.floor, 1);
  assert.equal(s.player.y, surface(p, s.player.x));
  assert.ok(s.player.y < GAP && s.player.y > GAP - 20);

  const t = newGame(seeded());
  Object.assign(aim(t, 45), { w: 100 });
  jump(t);
  run(t, 2);
  assert.equal(t.over, true);
});

test('a blinking platform cannot be landed on while it is gone', () => {
  const s = newGame(seeded());
  const p = aim(s, 0, 'blink');
  p.phase = BLINK_ON - 0.2; // it vanishes 0.2 s in and the jump takes about half a second
  jump(s);
  run(s, 2);
  assert.equal(s.over, true);
  assert.ok(visible(Object.assign({}, p, { landed: true }), 0));
});

test('a crumbling platform breaks if you stay on it too long', () => {
  const s = newGame(seeded());
  aim(s, 0, 'crumble');
  jump(s);
  run(s, 1);
  assert.equal(s.floor, 1);
  run(s, platformAt(s, 1).hold + 1);
  assert.equal(s.over, true);
});

test('higher platforms are faster and narrower, and tricky kinds appear', () => {
  for (let n = 1; n < 300; n++) {
    assert.ok(difficulty(n + 1).speed >= difficulty(n).speed);
    assert.ok(difficulty(n + 1).width <= difficulty(n).width);
  }
  assert.equal(difficulty(5).crumble + difficulty(5).blink + difficulty(5).shift, 0);
  assert.ok(difficulty(100).crumble > 0 && difficulty(100).blink > 0 && difficulty(100).shift > 0);
  assert.ok(difficulty(100).crumble + difficulty(100).blink + difficulty(100).shift < 1);
});

test('a planet sliding under you as you come down catches you, and a jump always ends', () => {
  // The planet comes in from the side while you fall: its surface rises past you between two steps.
  const s = newGame(seeded());
  const p = Object.assign(platformAt(s, 1), { kind: 'move', w: 100, v: -300 });
  jump(s);
  run(s, 0.4); // on the way down, above the planet top
  p.x = s.player.x + 56; // just beside you, sliding in
  run(s, 3);
  assert.ok(s.floor === 1 || s.over, `stuck in mode ${s.player.mode} at y ${s.player.y}`);

  // Whatever happens below you, falling far enough always ends the game.
  for (let seed = 1; seed <= 200; seed++) {
    const t = newGame(seeded(seed));
    for (let i = 0; i < 6 && !t.over; i++) { jump(t); run(t, 1.5); }
    assert.ok(t.over || t.player.mode === 'stand', `seed ${seed}: ${t.player.mode} at y ${t.player.y}`);
  }
});
