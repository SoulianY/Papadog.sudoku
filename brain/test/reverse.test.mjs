import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import reverse, { make } from '../src/games/reverse.js';
import { sprite } from '../src/art.js';

// A bare-bones DOM and clock, enough to run a round and tap the keys.
class Node {}
class El extends Node {
  constructor(tag) { super(); this.tag = tag; this.cls = new Set(); this.on = {}; this.kids = []; this.html = ''; const el = this;
    this.classList = { add: (...c) => c.forEach((x) => el.cls.add(x)), remove: (...c) => c.forEach((x) => el.cls.delete(x)), contains: (x) => el.cls.has(x) };
    this.style = { setProperty() {} }; this.offsetWidth = 0; }
  set className(v) { this.cls = new Set(v.split(' ').filter(Boolean)); }
  get className() { return [...this.cls].join(' '); }
  setAttribute() {} addEventListener(k, f) { this.on[k] = f; } append(...k) { this.kids.push(...k); }
  set innerHTML(v) { this.html = v; } get innerHTML() { return this.html; }
  tap() { this.on.pointerdown({ preventDefault() {} }); }
}

function play(level, seed, taps) {
  let now = 0, ended = null;
  const timers = [], els = [];
  globalThis.Node = Node;
  globalThis.document = { createElement: (t) => { const el = new El(t); els.push(el); return el; } };
  const r = { stage: new El(), pad: new El(), level, rng: seeded(seed), get live() { return !ended; },
    right() { ended = 'right'; }, wrong() { ended = 'wrong'; }, after(ms, fn) { timers.push({ t: now + ms, fn }); } };
  const m = make(level, seeded(seed));
  reverse.round(r);
  const slots = els.filter((el) => el.cls.has('slotbox'));
  const keys = r.pad.kids;
  const seen = [];
  // run the show: record which card is face up at each step
  for (let tm; (tm = timers.sort((a, b) => a.t - b.t).shift());) {
    now = tm.t; tm.fn();
    const up = slots.map((s, i) => (s.html ? i : -1)).filter((i) => i >= 0);
    if (up.length) { assert.equal(up.length, 1); seen.push([up[0], slots[up[0]].html]); }
  }
  const order = [];
  for (const id of taps(m)) {
    const before = slots.map((s) => s.html);
    keys.find((k) => k.html === sprite(id, 46)).tap();
    order.push(slots.findIndex((s, i) => s.html && !before[i]));
    if (ended) break;
  }
  delete globalThis.document;
  return { m, seen, order, slots, ended };
}

test('거꾸로 따라쟁이: the cards flip up one by one, then answers turn them over from the right end', () => {
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 15; seed++) {
    const { m, seen, order, slots, ended } = play(level, seed, (m) => m.answer);
    const n = m.seq.length;
    assert.deepEqual(seen.map(([i]) => i), m.seq.map((_, i) => i));
    seen.forEach(([i, html]) => assert.equal(html, sprite(m.seq[i], 30)));
    assert.deepEqual(order, m.seq.map((_, i) => n - 1 - i));
    slots.forEach((s, i) => assert.equal(s.html, sprite(m.seq[i], 30)));
    assert.equal(ended, 'right');
  }
});

test('거꾸로 따라쟁이: a wrong tap ends the round and shows the real row', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const { m, slots, ended } = play(5, seed, (m) => [m.pool.find((id) => id !== m.answer[0])]);
    assert.equal(ended, 'wrong');
    const n = m.seq.length;
    assert.ok(slots[n - 1].cls.has('rv-no'));
    slots.slice(0, -1).forEach((s, i) => assert.equal(s.html, sprite(m.seq[i], 30)));
  }
});
