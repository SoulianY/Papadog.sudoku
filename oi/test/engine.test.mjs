import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deck, start, apply, resolve, cukesOf, canPlay, lowest, topCard, alive } from '../src/engine.js';

const ORDER = ['a', 'b', 'c'];
let next = 0;
const id = () => `m${String(next++).padStart(5, '0')}`;

// Plays the whole game: each player plays their highest legal card (or the lowest when forced).
function playOut(seed, order, choose = (s, u) => s.hands[u].filter((c) => canPlay(s, u, c)).at(-1)) {
  let s = start(seed, order);
  const moves = [];
  let parent = '';
  while (s.winner === null) {
    const uid = s.turn;
    const m = { id: id(), parent, kind: 'play', uid, by: uid, card: choose(s, uid) };
    s = apply(s, m);
    moves.push(m);
    parent = m.id;
  }
  return { state: s, moves };
}

test('a round deals 60 cards, four of each, the same for the same seed', () => {
  const d = deck(42, 1);
  assert.equal(d.length, 60);
  for (let n = 1; n <= 15; n++) assert.equal(d.filter((c) => c === n).length, 4);
  assert.deepEqual(deck(42, 1), d);
  assert.notDeepEqual(deck(42, 2), d);
  const s = start(42, ORDER);
  assert.deepEqual(Object.keys(s.hands), ORDER);
  for (const u of ORDER) assert.equal(s.hands[u].length, 7);
  assert.equal(s.turn, 'a');
});

test('cucumbers per card', () => {
  assert.deepEqual([1, 2, 5, 6, 9, 10, 11, 12, 14, 15].map(cukesOf), [0, 1, 1, 2, 2, 3, 3, 4, 4, 5]);
});

test('you may play equal or higher, or your lowest card, nothing else', () => {
  const s = start(1, ORDER);
  s.hands = { a: [9, 12], b: [2, 7, 9, 13], c: [5] };
  const t = apply(s, { id: 'x', parent: '', kind: 'play', uid: 'a', by: 'a', card: 9 });
  assert.equal(topCard(t), 9);
  assert.ok(canPlay(t, 'b', 2)); // lowest
  assert.ok(!canPlay(t, 'b', 7));
  assert.ok(canPlay(t, 'b', 9)); // equal
  assert.ok(canPlay(t, 'b', 13));
  assert.ok(!canPlay(t, 'a', 12)); // not a's turn
});

test('an equal card takes the trick, and the taker leads next', () => {
  const s = start(1, ORDER);
  s.hands = { a: [9, 10], b: [9, 11], c: [3, 12] };
  let t = s;
  for (const [uid, card] of [['a', 9], ['b', 9], ['c', 3]]) t = apply(t, { id: uid, parent: '', kind: 'play', uid, by: uid, card });
  assert.equal(t.prev.taker, 'b');
  assert.equal(t.turn, 'b');
  assert.equal(t.trickNo, 2);
});

test('the 7th trick: cucumbers by the winning card, doubled by a 1; the taker leads the next round', () => {
  const s = start(1, ORDER);
  s.trickNo = 7;
  s.hands = { a: [9], b: [1], c: [5] };
  let t = s;
  for (const [uid, card] of [['a', 9], ['b', 1], ['c', 5]]) t = apply(t, { id: uid, parent: '', kind: 'play', uid, by: uid, card });
  assert.deepEqual({ taker: t.last.taker, gain: t.last.gain, double: t.last.double }, { taker: 'a', gain: 4, double: true });
  assert.equal(t.cukes.a, 4);
  assert.equal(t.round, 2);
  assert.equal(t.turn, 'a');
  assert.equal(t.prev, null);
});

test('five cucumbers and you are out; the next round starts after you; the last one left wins', () => {
  const s = start(1, ORDER);
  s.trickNo = 7;
  s.cukes.b = 3;
  s.hands = { a: [2], b: [6], c: [4] };
  let t = s;
  for (const [uid, card] of [['a', 2], ['b', 6], ['c', 4]]) t = apply(t, { id: uid, parent: '', kind: 'play', uid, by: uid, card });
  assert.equal(t.cukes.b, 5);
  assert.equal(t.outAt.b, 1);
  assert.equal(t.turn, 'c');
  assert.deepEqual(alive(t), ['a', 'c']);
  assert.equal(t.hands.b, undefined);

  const end = playOut(7, ['a', 'b']).state;
  assert.equal(alive(end).length, 1);
  assert.equal(end.winner, alive(end)[0]);
});

test('an auto move plays the lowest card; only an auto sent by another device marks the player away', () => {
  const s = start(3, ORDER);
  const low = lowest(s, 'a');
  const own = apply(s, { id: 'x', parent: '', kind: 'auto', uid: 'a', by: 'a' });
  assert.equal(own.trick[0].card, low);
  assert.equal(own.away.a, false);
  const other = apply(s, { id: 'x', parent: '', kind: 'auto', uid: 'a', by: 'b' });
  assert.equal(other.away.a, true);
  const back = apply(other, { id: 'y', parent: 'x', kind: 'play', uid: 'b', by: 'b', card: lowest(other, 'b') });
  assert.equal(back.away.a, true);
});

test('the same moves in any order give the same game, children may arrive before parents', () => {
  const { state, moves } = playOut(11, ORDER);
  const shuffled = [...moves].reverse();
  const r = resolve(11, ORDER, shuffled);
  assert.deepEqual(r.state, state);
  assert.equal(r.chain.length, moves.length);
  // a missing middle move leaves the rest waiting
  const partial = resolve(11, ORDER, moves.filter((_, i) => i !== 5));
  assert.equal(partial.chain.length, 5);
});

test('illegal moves are ignored', () => {
  const s = start(5, ORDER);
  const bad = s.hands.b[0];
  const r = resolve(5, ORDER, [
    { id: 'z1', parent: '', kind: 'play', uid: 'b', by: 'b', card: bad }, // not b's turn
    { id: 'z2', parent: '', kind: 'play', uid: 'a', by: 'c', card: s.hands.a[0] }, // sent for someone else
  ]);
  assert.equal(r.chain.length, 0);
});

test('a played card beats an auto for the same turn, unless the auto already has played cards after it', () => {
  const s = start(5, ORDER);
  const play = { id: 'p', parent: '', kind: 'play', uid: 'a', by: 'a', card: s.hands.a.at(-1) };
  const auto = { id: 'q', parent: '', kind: 'auto', uid: 'a', by: 'b' };
  assert.equal(resolve(5, ORDER, [auto, play]).chain[0].id, 'p');

  const t = apply(s, auto);
  const after1 = { id: 'q2', parent: 'q', kind: 'play', uid: 'b', by: 'b', card: lowest(t, 'b') };
  assert.equal(resolve(5, ORDER, [auto, after1, play]).chain[0].id, 'q');
});

test('a device cut off with only auto moves loses to the players who kept playing', () => {
  // Real game for everyone, while device c (cut off) declares autos for a and b on its own.
  const { moves } = playOut(21, ORDER);
  const real = moves.slice(0, 9);
  let s = start(21, ORDER);
  const lone = [];
  let parent = '';
  for (let i = 0; i < 15 && s.winner === null; i++) {
    const uid = s.turn;
    const m = uid === 'c'
      ? { id: `L${i}`, parent, kind: 'play', uid, by: 'c', card: lowest(s, 'c') }
      : { id: `L${i}`, parent, kind: 'auto', uid, by: 'c' };
    s = apply(s, m);
    lone.push(m);
    parent = m.id;
  }
  assert.ok(lone.length > real.length);
  const r = resolve(21, ORDER, [...lone, ...real]);
  assert.deepEqual(r.chain.map((m) => m.id), real.map((m) => m.id));
});

test('the cards played this round are remembered, and forgotten when a new round is dealt', () => {
  const s = start(1, ORDER);
  s.trickNo = 7;
  s.hands = { a: [9], b: [1], c: [5] };
  let t = s;
  t = apply(t, { id: 'a', parent: '', kind: 'play', uid: 'a', by: 'a', card: 9 });
  assert.deepEqual(t.played, [9]);
  for (const [uid, card] of [['b', 1], ['c', 5]]) t = apply(t, { id: uid, parent: '', kind: 'play', uid, by: uid, card });
  assert.deepEqual(t.played, []);
});
