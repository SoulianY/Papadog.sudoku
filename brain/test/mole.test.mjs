import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import mole, { make } from '../src/games/mole.js';
import { sprite } from '../src/art.js';

test('두더지 짝꿍: distinct decoys, more look-alikes and faster moles as the level rises', () => {
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 60; seed++) {
    const m = make(level, seeded(seed * 31 + level));
    assert.ok(m.decoys.length >= 2 && new Set(m.decoys).size === m.decoys.length);
    assert.ok(!m.decoys.includes(m.target));
    assert.ok(m.up >= 650 && m.gap >= 300 && m.up > m.gap);
  }
  assert.ok(make(10, seeded(1)).up < make(1, seeded(1)).up);
});

test('두더지 짝꿍: smooth vector thumbnail, no pixel steps', () => {
  assert.match(mole.thumb, /^<svg viewBox="0 0 100 100">/);
  assert.doesNotMatch(mole.thumb, /crispEdges/);
});

// A bare-bones DOM and clock, enough to run a round and play it perfectly.
class Node {}
class El extends Node {
  constructor() { super(); this.cls = new Set(); this.on = {}; this.kids = []; const el = this;
    this.classList = { add: (...c) => { for (const x of c) { if (x === 'up' && !el.cls.has('up')) el.hooks?.up(el); el.cls.add(x); } },
      remove: (...c) => { for (const x of c) { if (x === 'up' && el.cls.has('up')) el.hooks?.down(el); el.cls.delete(x); } }, contains: (x) => el.cls.has(x) };
    this.style = { setProperty() {} }; }
  set className(v) { this.cls = new Set(v.split(' ').filter(Boolean)); }
  get className() { return [...this.cls].join(' '); }
  setAttribute() {} addEventListener(k, f) { this.on[k] = f; } append(...k) { this.kids.push(...k); } remove() {}
  set innerHTML(v) { this.html = v; } insertAdjacentHTML() {}
}

test('두더지 짝꿍: a mole always stays up its full time, even in a hole that was just tapped', () => {
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 20; seed++) {
    let now = 0, timers = [], misses = 0, hits = 0, ended = null;
    const holes = [], lives = [];
    const hooks = { up: (el) => { el.t = now; el.tapped = false; }, down: (el) => { if (!el.tapped) lives.push(now - el.t); } };
    globalThis.Node = Node;
    globalThis.document = { createElement: () => { const el = new El(); el.hooks = hooks; holes.push(el); return el; } };
    const m = make(level, seeded(seed));
    const r = { stage: new El(), level, rng: seeded(seed), get live() { return !ended; },
      hit() { hits++; }, miss() { misses++; }, next() { ended = 'next'; },
      after(ms, fn) { timers.push({ t: now + ms, fn }); } };
    mole.round(r);
    const field = holes.filter((el) => el.cls.has('mole-hole'));
    while (!ended && now < 60000) {
      const end = now + 10;
      for (let tm; !ended && (tm = timers.filter((x) => x.t <= end).sort((a, b) => a.t - b.t)[0]);) { timers.splice(timers.indexOf(tm), 1); now = tm.t; tm.fn(); }
      now = end;
      // Perfect player: taps each target mole 120 ms after it comes up.
      for (const el of field) if (el.cls.has('up') && !el.cls.has('good') && !el.tapped && now - el.t >= 120 && el.kids[0].kids[0].kids[0].html === sprite(m.target, 40)) {
        el.tapped = true; el.on.pointerdown({ preventDefault() {} });
      }
    }
    assert.equal(ended, 'next', `level ${level} seed ${seed}: round ends`);
    assert.equal(misses, 0, `level ${level} seed ${seed}: no misses for a perfect player`);
    assert.equal(hits, 4);
    for (const t of lives) assert.equal(t, m.up, `level ${level} seed ${seed}: untapped mole lived ${t} ms, expected ${m.up}`);
  }
  delete globalThis.document;
});
