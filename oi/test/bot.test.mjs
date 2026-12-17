import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, apply, canPlay, topCard } from '../src/engine.js';
import { choose } from '../src/bot.js';

const ORDER = ['c', 'p1', 'p2', 'p3', 'p4', 'p5'];
// A repeatable random source for the computer's play-outs.
function seeded(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// The plain way: the highest card you may play, else your lowest.
const plain = (s, u) => { const ok = s.hands[u].filter((c) => c >= topCard(s)); return ok.length ? ok.at(-1) : s.hands[u][0]; };
const play = (s, u, card) => apply(s, { id: 'x', parent: '', kind: 'play', uid: u, by: u, card });

test('the computer always plays a card it may play, at every level', () => {
  for (const level of ['easy', 'normal', 'hard']) {
    const rand = seeded(1);
    let s = start(3, ORDER);
    for (let i = 0; i < 60 && s.winner === null; i++) {
      const u = s.turn;
      const c = choose(s, u, level, rand);
      assert.ok(canPlay(s, u, c), `${level}: ${u} played ${c}`);
      s = play(s, u, c);
    }
  }
});

test('easy plays the plain way', () => {
  let s = start(4, ORDER);
  for (let i = 0; i < 42; i++) {
    assert.equal(choose(s, s.turn, 'easy'), plain(s, s.turn));
    s = play(s, s.turn, plain(s, s.turn));
  }
});

test('normal takes fewer cucumbers than players who play the plain way', () => {
  let mine = 0;
  let theirs = 0;
  const rounds = 60;
  for (let g = 0; g < rounds; g++) {
    const rand = seeded(g + 1);
    let s = start(500 + g, ORDER);
    while (s.round === 1) s = play(s, s.turn, s.turn === 'c' ? choose(s, 'c', 'normal', rand) : plain(s, s.turn));
    if (s.last.taker === 'c') mine += s.last.gain;
    else theirs += s.last.gain / 5;
  }
  assert.ok(mine < theirs, `computer ${mine / rounds} per round, others ${theirs / rounds}`);
});
