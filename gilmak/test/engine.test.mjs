import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, apply, steps, wallFits, wallTrouble, legal, autoStep, distance, resolve } from '../src/engine.js';
import { choose } from '../src/bot.js';

const O = ['a', 'b'];
const step = (uid, to) => ({ id: `${uid}${to}`, parent: '', kind: 'play', uid, by: uid, to });
const wall = (uid, r, c, o) => ({ id: `${uid}${r}${c}${o}`, parent: '', kind: 'play', uid, by: uid, wall: { r, c, o } });
const sorted = (list) => list.map(String).sort();

test('the pieces start in the middle of their edges and step one square', () => {
  const s = start(0, O);
  assert.deepEqual(s.pos, { a: [8, 4], b: [0, 4] });
  assert.equal(s.turn, 'a');
  assert.deepEqual(sorted(steps(s)), sorted([[7, 4], [8, 3], [8, 5]]));
  const t = apply(s, step('a', [7, 4]));
  assert.equal(t.turn, 'b');
  assert.ok(!legal(t, step('a', [6, 4]))); // not a's turn
  assert.ok(!legal(t, step('b', [2, 4]))); // two squares
});

test('a draw (the seed) decides who goes first; the first player starts at the bottom', () => {
  const s = start(1, O);
  assert.deepEqual(s.order, ['b', 'a']);
  assert.equal(s.turn, 'b');
  assert.deepEqual(s.pos, { b: [8, 4], a: [0, 4] });
});

test('a piece jumps over the other, or past it to the side when a wall is behind it', () => {
  const s = start(0, O);
  s.pos = { a: [5, 4], b: [4, 4] };
  assert.ok(steps(s).some(([r, c]) => r === 3 && c === 4));
  s.walls = [{ r: 3, c: 4, o: 'h', by: 'b' }]; // behind b
  const options = sorted(steps(s));
  assert.ok(options.includes('4,3') && options.includes('4,5') && !options.includes('3,4'));
});

test('walls block steps, may not overlap or cross, and may not cut anyone off', () => {
  const s = start(0, O);
  s.walls = [{ r: 7, c: 4, o: 'h', by: 'b' }]; // right above a
  assert.ok(!steps(s).some(([r]) => r === 7));
  assert.ok(!wallFits(s, { r: 7, c: 5, o: 'h' })); // overlaps
  assert.ok(!wallFits(s, { r: 7, c: 4, o: 'v' })); // crosses
  assert.ok(wallFits(s, { r: 7, c: 6, o: 'h' }));
  // a in the corner (8, 0): a wall above (8, 0)–(8, 1) and one to the right of them would shut a in.
  const t = start(0, O);
  t.pos.a = [8, 0];
  t.walls = [{ r: 7, c: 0, o: 'h', by: 'b' }];
  t.turn = 'b';
  assert.ok(!wallFits(t, { r: 7, c: 1, o: 'v' }));
  assert.equal(wallTrouble(t, { r: 7, c: 1, o: 'v' }), 'a'); // says whose way out it would close
  assert.equal(wallTrouble(t, { r: 7, c: 0, o: 'v' }), 'overlap');
  assert.ok(wallFits(t, { r: 5, c: 1, o: 'v' }));
  assert.equal(distance(t, 'a'), 10); // two squares right, then eight up
});

test('ten walls each, then no more', () => {
  let s = start(0, O);
  for (let i = 0; i < 10; i++) {
    s = apply(s, wall(s.turn, 0, 0, 'h'));
    s.walls.pop(); // keep the board free; only the count matters here
  }
  assert.equal(s.left.a, 5);
  s.left.a = 0;
  s.turn = 'a';
  assert.ok(!legal(s, wall('a', 4, 4, 'h')));
});

test('reaching the far row wins; time running out steps along the shortest way', () => {
  const s = start(0, O);
  assert.deepEqual(autoStep(s), [7, 4]);
  s.pos.a = [1, 4];
  const t = apply(s, step('a', [0, 4]));
  assert.equal(t.winner, 'a');
  assert.equal(t.turn, null);
  const u = apply(start(0, O), { id: 'x', parent: '', kind: 'auto', uid: 'a', by: 'b' });
  assert.deepEqual(u.pos.a, [7, 4]);
  assert.equal(u.away.a, true);
});

test('moves in any order settle into the same game', () => {
  const m1 = { ...step('a', [7, 4]), id: 'm1' };
  const m2 = { ...wall('b', 6, 4, 'h'), id: 'm2', parent: 'm1' };
  const m3 = { ...step('a', [7, 3]), id: 'm3', parent: 'm2' };
  const a = resolve(0, O, [m1, m2, m3]);
  const b = resolve(0, O, [m3, m2, m1]);
  assert.deepEqual(a.state, b.state);
  assert.equal(a.chain.length, 3);
});

// Plays a game between two players ((s, uid) → { to } | { wall }), checking every move is legal.
function play(a, b, first) {
  let s = start(0, ['a', 'b']);
  s.turn = first;
  for (let i = 0; i < 300 && s.winner === null; i++) {
    const uid = s.turn;
    const m = { kind: 'play', uid, by: uid, ...(uid === 'a' ? a : b)(s, uid) };
    assert.ok(legal(s, m), JSON.stringify(m));
    s = apply(s, m);
  }
  return s.winner;
}
const runner = (s, uid) => ({ to: autoStep(s, uid) });
const level = (l) => (s, uid) => choose(s, uid, l);

test('the computer makes legal moves at every level; normal and hard beat a player who only runs', () => {
  for (const first of ['a', 'b']) {
    play(level('easy'), runner, first);
    assert.equal(play(level('normal'), runner, first), 'a');
    assert.equal(play(level('hard'), runner, first), 'a');
  }
});

test('hard beats normal', () => {
  for (const first of ['a', 'b']) {
    assert.equal(play(level('hard'), level('normal'), first), 'a');
  }
});
