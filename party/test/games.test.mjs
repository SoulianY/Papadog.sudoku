import test from 'node:test';
import assert from 'node:assert/strict';
import { rng, timetable } from '../src/rand.js';
import { GAMES, ORDER } from '../src/games/index.js';
import { pose } from '../src/games/photo.js';
import { answer } from '../src/games/rps.js';
import { newRun, record, stageOf } from '../src/arcade.js';
import { bounceFilter } from '../src/input-filter.js';

// Feed a sorted press list [[b, t]…] and run the clock past the end.
function play(id, level, seed, presses) {
  const G = GAMES[id];
  const p = G.make(level, rng(seed));
  const g = G.create(p);
  for (const [b, t] of [...presses].sort((a, c) => a[1] - c[1])) { g.advance(t); g.press(b, t); }
  g.advance(60);
  return { p, g, r: g.result() };
}
// Step the clock and let a strategy press when it wants (for games whose timetable depends on the player).
function live(id, level, seed, decide) {
  const G = GAMES[id];
  const p = G.make(level, rng(seed));
  const g = G.create(p);
  for (let t = 0; t < 60 && !g.over(t); t = +(t + 0.005).toFixed(3)) {
    g.advance(t);
    for (const b of decide(g, p, t)) g.press(b, t);
  }
  return g.result();
}

const ideal = {
  photo: (p) => p.windows.slice(0, 5).map((w) => [1, w.w + p.l / 2]),
  rope: () => Array.from({ length: 100 }, (_, i) => [i % 2 ? 2 : 0, 0.05 + i * 0.1]),
  bubble: (p) => p.items.filter((x) => !x.bee).flatMap((x) => [[0, x.t], [2, x.t + 0.001]]),
  fruit: (p) => p.fruits.map((f) => [f.lane, f.t]),
  dig: () => [],
};

test('timetable keeps minimum gaps, stays inside, same seed same times', () => {
  for (let s = 0; s < 300; s++) {
    const t = timetable(rng(s), 12, 2, 14.7, 0.6);
    assert.ok(t[0] >= 2 && t.at(-1) <= 14.7);
    for (let i = 1; i < t.length; i++) assert.ok(t[i] - t[i - 1] >= 0.6 - 1e-9);
    assert.deepEqual(t, timetable(rng(s), 12, 2, 14.7, 0.6));
  }
  assert.throws(() => timetable(rng(1), 30, 0, 10, 0.6));
});

test('every level can be cleared with exact presses, and doing nothing fails', () => {
  for (const id of ['photo', 'rope', 'bubble', 'fruit']) {
    for (let level = 1; level <= 5; level++) {
      for (let s = 0; s < 200; s++) {
        const { p, r } = play(id, level, s, ideal[id](GAMES[id].make(level, rng(s))));
        assert.ok(r.pass, `${id} L${level} seed ${s}`);
        assert.equal(play(id, level, s, []).r.pass, false);
        if (p.T) for (const x of p.items ?? p.fruits ?? []) assert.ok(x.t <= p.T - 0.3 + 1e-9);
      }
    }
  }
  for (let level = 1; level <= 5; level++) for (let s = 0; s < 100; s++) {
    assert.ok(live('rps', level, s, (g, p, t) => (g.phase === 'ask' && !g.pending && t >= g.qStart + 0.2 ? [p.qs[g.qi].ans] : [])).pass);
    assert.ok(live('clock', level, s, (g, p, t) => (g.phase === 'run' && t >= g.start + g.target ? [1] : [])).pass);
    assert.equal(live('rps', level, s, () => []).pass, false);
    assert.equal(live('clock', level, s, () => []).pass, false);
  }
});

test('same seed, same problem', () => {
  for (const id of Object.keys(GAMES)) assert.deepEqual(GAMES[id].make(3, rng(42)), GAMES[id].make(3, rng(42)));
});

test('rope: alternate climbs, same side slips, top ends early, 66 ms limit', () => {
  let { g } = play('rope', 1, 1, [[0, 1], [0, 1.1], [0, 1.2], [2, 1.3]]);
  assert.equal(g.h, 1); // up, slip, slip(0), up
  ({ g } = play('rope', 1, 1, [[0, 1], [2, 1.065]]));
  assert.equal(g.h, 1);
  ({ g } = play('rope', 1, 1, [[0, 1], [2, 1.066]]));
  assert.equal(g.h, 2);
  const run = play('rope', 1, 1, Array.from({ length: 60 }, (_, i) => [i % 2 ? 2 : 0, 0.1 + i * 0.1]));
  assert.equal(run.g.h, 60);
  assert.ok(run.g.over(6.0 + 0.3) && !run.g.over(6.2));
});

test('dig: 10 points a press, 66 ms across buttons', () => {
  const { r } = play('dig', 1, 1, [[0, 1], [1, 1.05], [2, 1.07], [0, 11]]);
  assert.equal(r.score, 20);
});

test('bubble: pair window, empty clap and bee cost −1 and stiffen, one hand only just stiffens', () => {
  const p = GAMES.bubble.make(3, rng(5));
  const a = p.items.find((x) => !x.bee), bee = p.items.find((x) => x.bee);
  let { g } = play('bubble', 3, 5, [[0, a.t - 0.04], [2, a.t + 0.039]]);
  assert.equal(g.popped, 1);
  ({ g } = play('bubble', 3, 5, [[0, a.t - 0.04], [2, a.t + 0.041]]));
  assert.equal(g.popped, 0);
  assert.equal(g.judged[p.items.indexOf(a)], 'knocked');
  ({ g } = play('bubble', 3, 5, [[0, a.t - 0.4], [2, a.t - 0.4], [0, a.t], [2, a.t]]));
  assert.equal(g.popped, 0); // empty clap stiffens 0.5 s, so the clap on the bubble is blocked
  assert.equal(g.judged[p.items.indexOf(a)], 'miss');
  ({ g } = play('bubble', 3, 5, [[0, a.t], [2, a.t], [0, a.t + 0.55], [2, a.t + 0.55]]));
  assert.equal(g.popped, 0); // empty clap after the stiff: −1
  ({ g } = play('bubble', 3, 5, [[0, bee.t], [2, bee.t]]));
  assert.equal(g.judged[p.items.indexOf(bee)], 'stung');
  ({ g } = play('bubble', 3, 5, [[0, 14.95]]));
  assert.equal(g.stiffUntil, -1); // one hand decided after T: dropped
  ({ g } = play('bubble', 3, 5, [[0, 15], [2, 15.07]]));
  assert.equal(g.ev.filter((e) => e.k === 'clap').length, 1); // partner allowed until T + 80 ms
});

test('rps: answers, another button within 80 ms is wrong, same button ignored', () => {
  assert.equal(answer('win', 0), 1);
  assert.equal(answer('lose', 1), 0);
  assert.equal(answer('draw', 2), 2);
  const p = GAMES.rps.make(3, rng(9));
  const q = p.qs[0];
  let { g } = play('rps', 3, 9, [[q.ans, 0.3]]);
  assert.equal(g.count, 1);
  ({ g } = play('rps', 3, 9, [[q.ans, 0.3], [(q.ans + 1) % 3, 0.379]]));
  assert.equal(g.count, 0);
  assert.equal(g.ev[0].k, 'wrong');
  ({ g } = play('rps', 3, 9, [[q.ans, 0.3], [q.ans, 0.35]]));
  assert.equal(g.count, 1);
  for (let i = 2; i < p.qs.length; i++) {
    assert.ok(!(p.qs[i].ans === p.qs[i - 1].ans && p.qs[i].ans === p.qs[i - 2].ans));
    assert.ok(!(p.qs[i].order === p.qs[i - 1].order && p.qs[i].hand === p.qs[i - 1].hand));
  }
});

test('fruit: a press with nothing near locks only that lane for 0.8 s', () => {
  const p = GAMES.fruit.make(1, rng(3));
  const f = p.fruits[0];
  const other = (f.lane + 1) % 3;
  const { g } = play('fruit', 1, 3, [[f.lane, f.t - 0.5], [f.lane, f.t], [other, f.t - 0.45]]);
  assert.equal(g.judged[0], 'miss');
  assert.ok(g.lockUntil[other] > 0);
});

test('photo: at most two friends smile outside a window, doze only in decoys, decoy count', () => {
  for (let level = 1; level <= 5; level++) for (let s = 0; s < 60; s++) {
    const p = GAMES.photo.make(level, rng(s));
    assert.equal(p.decoys.length, [0, 0, 1, 2, 3][level - 1]);
    for (let t = 0; t < 15; t += 0.01) {
      const poses = [0, 1, 2].map((f) => pose(p, f, t));
      const inWin = p.windows.some(({ w }) => t >= w && t <= w + p.l);
      const smiles = poses.filter((x) => x === 'smile').length;
      if (!inWin) assert.ok(smiles <= 2, `L${level} s${s} t${t}`);
      else assert.equal(smiles, 3);
      if (poses.includes('doze')) assert.ok(p.decoys.some(({ d }) => t >= d - 2 * p.s - 0.3 && t <= d + 0.4));
    }
  }
});

test('photo: shutter cool-down does not use film; 5 films end the stage', () => {
  const p = GAMES.photo.make(1, rng(2));
  const w = p.windows[0].w + 0.1;
  const { g } = play('photo', 1, 2, [[1, w], [1, w + 0.3], [0, w + 0.8], [1, w + 0.7]]);
  assert.equal(g.films, 3);
});

test('clock: score formula and timeout', () => {
  const p = GAMES.clock.make(1, rng(4));
  const g = GAMES.clock.create(p);
  g.advance(0.8);
  assert.equal(g.phase, 'run');
  g.press(0, 0.8 + g.target);
  assert.equal(g.tries[0].pts, 400);
  g.advance(1.8 + g.target);
  assert.equal(g.phase, 'show');
});

// GDD §5.7: paused after the digits hid → that try is void and starts again with a new target (any number of times).
test('clock: a try paused while hidden starts again, however often', () => {
  const p = GAMES.clock.make(5, rng(9));
  const g = GAMES.clock.create(p);
  let t = 0;
  for (let k = 0; k < 40; k++) {
    t += 0.8; g.advance(t);
    assert.equal(g.phase, 'run');
    g.voidTry(t + p.hide - 0.01); // not hidden yet: the try goes on
    assert.equal(g.phase, 'run');
    t += p.hide + 0.01; g.voidTry(t);
    assert.equal(g.phase, 'show');
    assert.ok(Number.isFinite(g.target), `target after ${k + 1} voids`);
  }
  assert.equal(g.tries.length, 0);
});

test('mashing does not clear the goal (rough check, fixed seeds)', () => {
  let pass = 0, n = 0;
  for (let level = 1; level <= 5; level++) for (let s = 0; s < 100; s++) {
    n += 3;
    const mash = (b) => Array.from({ length: 150 }, (_, i) => [b(i), 0.1 * i + 0.013 * s % 0.1]);
    pass += play('fruit', level, s, mash((i) => i % 3)).r.pass;
    pass += play('bubble', level, s, mash((i) => (i % 2 ? 2 : 0))).r.pass;
    pass += play('photo', level, s, mash(() => 1)).r.pass;
  }
  assert.ok(pass / n < 0.05, `${pass}/${n}`);
});

test('arcade: hearts, laps, multiplier, briefing length', () => {
  const run = newRun(1);
  assert.equal(stageOf(run).brief, 2.5);
  for (let i = 0; i < 8; i++) record(run, { score: 100, pass: i === 0 ? false : (ORDER[i] === 'dig' ? null : true) });
  assert.equal(run.hearts, 2);
  assert.equal(run.lap, 2);
  assert.equal(run.total, 800);
  assert.equal(stageOf(run).brief, 1.2);
  assert.equal(record(run, { score: 101, pass: true }).gained, 152);
  record(run, { score: 0, pass: false });
  assert.equal(record(run, { score: 0, pass: false }).over, true);
});

test('bounce filter: 39 ms dropped, 40 ms counted, buttons separate', () => {
  const f = bounceFilter();
  assert.ok(f(0, 1));
  assert.ok(!f(0, 1.039));
  assert.ok(f(1, 1.01));
  assert.ok(f(0, 1.08));
});
