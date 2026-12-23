import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATS, GAMES } from '../src/games/index.js';
import { seeded } from '../src/rand.js';
import { count, rotate } from '../src/iso.js';
import { sameFace } from '../src/art.js';
import * as mole from '../src/games/mole.js';
import * as dark from '../src/games/dark.js';
import * as blur from '../src/games/blur.js';
import * as pieces from '../src/games/pieces.js';
import * as cage from '../src/games/cage.js';
import * as reverse from '../src/games/reverse.js';
import * as faces from '../src/games/faces.js';
import * as hide from '../src/games/hide.js';
import * as drop from '../src/games/drop.js';
import * as sort from '../src/games/sort.js';
import * as cube from '../src/games/cube.js';
import * as scale from '../src/games/scale.js';
import * as balloon from '../src/games/balloon.js';
import * as hammer from '../src/games/hammer.js';
import * as balls from '../src/games/balls.js';
import * as rail from '../src/games/rail.js';
import * as patch from '../src/games/patch.js';
import * as diff from '../src/games/diff.js';
import * as topview from '../src/games/topview.js';

// Every level, many seeds.
function each(mod, check) {
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 60; seed++) check(mod.make(level, seeded(seed * 7919 + level)), level);
}
const uniq = (list, key = JSON.stringify) => new Set(list.map(key)).size === list.length;

test('five categories with four minigames each, all fields filled in', () => {
  assert.equal(GAMES.length, 20);
  assert.ok(uniq(GAMES.map((g) => g.id), String));
  for (const c of CATS) assert.equal(GAMES.filter((g) => g.cat === c.id).length, 4, c.id);
  for (const g of GAMES) for (const k of ['id', 'cat', 'name', 'who', 'desc', 'line', 'hint']) assert.ok(g[k], `${g.id}.${k}`);
  for (const g of GAMES) assert.ok(['raccoon', 'cat'].includes(g.who));
});

test('두더지 짝꿍: decoys are never the target', () => each(mole, (m) => assert.ok(!m.decoys.includes(m.target))));

test('손전등 숲: exactly one kind is the most common', () => each(dark, (m) => {
  const most = Math.max(...m.counts);
  assert.equal(m.counts.filter((c) => c === most).length, 1);
  assert.equal(m.kinds[m.counts.indexOf(most)], m.answer);
}));

test('흐림 탐정: four different names, one of them right', () => each(blur, (m) => {
  assert.equal(m.choices.length, 4);
  assert.ok(uniq(m.choices) && m.choices.includes(m.answer));
}));

test('조각 퍼즐: the pieces can fill the shape exactly', () => each(pieces, (m) => {
  const shape = new Set(m.shape.map(String));
  assert.equal(m.pieces.reduce((n, p) => n + p.length, 0), shape.size);
  const forms = (p) => { const out = [p]; for (let i = 0; i < 3; i++) out.push(pieces.turn(out.at(-1))); return out; };
  const solve = (i, used) => {
    if (i === m.pieces.length) return used.size === shape.size;
    for (const f of forms(m.pieces[i])) for (const at of m.shape) {
      const cells = f.map(([x, y]) => String([x + at[0] - f[0][0], y + at[1] - f[0][1]]));
      if (cells.every((c) => shape.has(c) && !used.has(c)) && solve(i + 1, new Set([...used, ...cells]))) return true;
    }
    return false;
  };
  assert.ok(solve(0, new Set()));
}));

test('새장 셔플: following the moves by hand finds the same cage', () => {
  assert.equal(cage.follow({ bird: 0, moves: [[0, 1], [1, 2, 3], [0, 3]] }), 2);
  each(cage, (m, level) => {
    const slots = Array.from({ length: m.n }, (_, i) => i); // slots[s] = cage standing in slot s
    for (const mv of m.moves) {
      assert.ok(mv.length === 2 || (mv.length === 3 && level >= 3 && Math.max(...mv) - Math.min(...mv) === 2));
      assert.equal(new Set(mv).size, mv.length);
      assert.ok(mv.every((s) => s >= 0 && s < m.n));
      const was = [...slots];
      mv.forEach((s, i) => { slots[mv[(i + 1) % mv.length]] = was[s]; });
    }
    assert.equal(slots.indexOf(m.bird), cage.follow(m));
  });
});

test('거꾸로 따라쟁이: the answer is the sequence reversed, no picture twice in a row', () => each(reverse, (m) => {
  assert.deepEqual(m.answer, [...m.seq].reverse());
  m.seq.forEach((id, i) => assert.ok(m.pool.includes(id) && (i === 0 || id !== m.seq[i - 1])));
}));

test('창밖 얼굴: exactly one montage card fits the question', () => each(faces, (m, level) => {
  assert.ok(uniq(m.seen) && uniq(m.choices));
  assert.equal(m.choices.length, level >= 6 ? 4 : 3);
  // Cards must look different on screen, from each other and (but the answer) from every passenger.
  m.choices.forEach((f, i) => m.choices.slice(i + 1).forEach((g) => assert.ok(!faces.looksSame(f, g))));
  const fits = (f) => m.seen.some((s) => faces.looksSame(s, f)) && (m.kind === 'seen' || f[m.feat] !== 0);
  assert.deepEqual(m.choices.filter(fits), [m.answer]);
  if (m.kind === 'cond') assert.ok(m.choices.filter((f) => f[m.feat] !== 0).length >= 2); // the feature alone does not give it away
}));

test('카드 속 동물: the asked animal is on exactly one card', () => each(hide, (m) => assert.equal(m.cards.filter((c) => c === m.target).length, 1)));

test('블록 덜기: every target column can be reached by removing blocks', () => each(drop, (m) => {
  m.start.forEach((col, i) => assert.ok(drop.reachable(col, m.target[i])));
  assert.ok(m.start.some((col, i) => col.join() !== m.target[i].join()));
}));

test('주제 골라 담기: 3–6 of the 10 pictures fit the topic, one tray slot each', () => each(sort, (m) => {
  const fit = m.items.filter((id) => m.topic.ids.includes(id)).length;
  assert.ok(fit >= 3 && fit <= 6);
  assert.equal(m.fit, fit);
}));

test('블록 세기: the answer is the block count, among four different choices; turning keeps the count', () => each(cube, (m) => {
  if (m.kind === 'shape') return; // shape rounds: brain/test/cube.test.mjs
  assert.equal(m.answer, count(m.map));
  assert.equal(count(rotate(m.map)), m.answer);
  assert.equal(m.choices.length, 4);
  assert.ok(uniq(m.choices) && m.choices.includes(m.answer) && m.choices.every((c) => c > 0));
}));

test('저울 추리: the balances alone single out the answer', () => each(scale, (m) => {
  const better = (a, b) => (m.ask === 'heavy' ? m.weight[a] > m.weight[b] : m.weight[a] < m.weight[b]);
  const losers = new Set(m.pairs.map(([a, b]) => (better(a, b) ? b : a)));
  assert.deepEqual(m.items.filter((id) => !losers.has(id)), [m.answer]);
}));

test('숫자 풍선: different values, and each label works out to its value', () => each(balloon, (m) => {
  assert.ok(uniq(m.balloons.map((b) => b.v)));
  for (const b of m.balloons) assert.equal(Function(`return ${b.label.replace('×', '*').replace('−', '-')}`)(), b.v);
  assert.deepEqual(m.order, m.balloons.map((b) => b.v).sort((a, b) => (m.up ? a - b : b - a)));
}));

test('덧셈 망치: some blocks must go, and some set of blocks adds up to the target', () => each(hammer, (m) => {
  assert.ok(m.target < m.nums.reduce((a, b) => a + b, 0));
  const sums = m.nums.reduce((s, v) => new Set([...s, ...[...s].map((x) => x + v)]), new Set([0]));
  assert.ok(sums.has(m.target));
}));

test('빨간 공 파란 공: the answer matches the balls that fell', () => each(balls, (m) => {
  const red = m.seq.filter((c) => c === 'r').length, blue = m.seq.length - red;
  assert.equal(m.answer, red > blue ? 'r' : blue > red ? 'b' : '=');
  assert.ok(m.seq.length >= 6);
}));

test('기찻길 잇기: the track runs from 출발역 back up to 도착역 without meeting itself; gaps never touch; the tray has every missing piece', () => each(rail, (m) => {
  const STEP = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }, OPP = { n: 's', s: 'n', e: 'w', w: 'e' };
  assert.notEqual(m.start, m.goal);
  assert.equal(new Set(m.path.map((p) => `${p.x},${p.y}`)).size, m.path.length);
  let x = m.start, y = 0, from = 'n', steps = 0;
  for (;;) {
    const c = m.path.find((p) => p.x === x && p.y === y);
    assert.ok(c && c.piece.includes(from), `track breaks at ${x},${y}`);
    assert.equal(c, m.path[steps]);
    const out = c.piece.replace(from, '');
    if (out === 'n' && y === 0) { assert.equal(x, m.goal); break; }
    [x, y] = [x + STEP[out][0], y + STEP[out][1]];
    assert.ok(x >= 0 && x < m.cols && y >= 0 && y < m.rows, 'stays on the map');
    from = OPP[out];
    assert.ok(++steps < 100);
  }
  assert.equal(steps, m.path.length - 1);
  for (const a of m.gaps) for (const b of m.gaps) assert.notEqual(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1);
  const tray = [...m.tray];
  for (const g of m.gaps) { const i = tray.indexOf(g.piece); assert.ok(i >= 0); tray.splice(i, 1); }
  assert.ok(m.tray.every((p) => rail.PIECES.includes(p)));
}));

test('빈 조각 찾기: exactly one piece fits the hole in shape and picture, the rest look different', () => each(patch, (m, level) => {
  assert.equal(m.choices.length, level < 3 ? 3 : 4);
  assert.ok(m.choices.includes(m.answer));
  assert.ok(patch.busy(patch.look(m, m.answer).colors));
  assert.deepEqual(m.answer.at, m.hole.at);
  for (const a of m.choices) for (const b of m.choices) if (a !== b) assert.ok(patch.gap(m, a, b) >= patch.NEAR);
  for (const c of m.choices) if (c.tint) assert.ok(patch.far(c.tint.f, m.scene[c.tint.i].f));
}));

test('틀린 곳 찾기: the pictures differ exactly at the marked places', () => each(diff, (m) => {
  m.a.forEach((id, i) => assert.equal(id !== m.b[i], m.diffs.includes(i)));
}));

test('위에서 보기: four different views, exactly one matches the blocks', () => each(topview, (m) => {
  const seen = m.map.map((row) => row.map((v) => (v ? 1 : 0)));
  assert.equal(m.choices.length, 4);
  assert.ok(uniq(m.choices));
  assert.equal(m.choices.filter((c) => JSON.stringify(c) === JSON.stringify(seen)).length, 1);
}));
