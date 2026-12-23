import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import dark, { make, SHADE } from '../src/games/dark.js';
import { sprite } from '../src/art.js';

// A bare-bones DOM, enough to build a round and tap an answer.
class Node {}
class El extends Node {
  constructor(tag) { super(); this.tag = tag; this.cls = new Set(); this.on = {}; this.kids = []; this.html = ''; this.clientWidth = 320; this.clientHeight = 300; const el = this;
    this.classList = { add: (...c) => c.forEach((x) => el.cls.add(x)), remove: (...c) => c.forEach((x) => el.cls.delete(x)), contains: (x) => el.cls.has(x) };
    this.style = { setProperty() {} }; }
  set className(v) { this.cls = new Set(v.split(' ').filter(Boolean)); }
  get className() { return [...this.cls].join(' '); }
  setAttribute() {} addEventListener(k, f) { this.on[k] = f; } append(...k) { this.kids.push(...k); }
  set innerHTML(v) { this.html = v; } get innerHTML() { return this.html; }
  get text() { return this.kids.map((k) => (k instanceof El ? k.text : String(k))).join(''); }
}
const all = (el, out = []) => { out.push(el); for (const k of el.kids) if (k instanceof El) all(k, out); return out; };

function play(level, seed, pick) {
  globalThis.Node = Node;
  globalThis.document = { createElement: (t) => new El(t) };
  let result = null;
  const r = { stage: new El('div'), pad: new El('div'), level, rng: seeded(seed), get live() { return !result; },
    right() { result = 'right'; }, wrong() { result = 'wrong'; }, frame() {}, after() {} };
  dark.round(r);
  const m = make(level, seeded(seed));
  const box = r.stage.kids.find((k) => k.cls.has('dark'));
  const ret = { r, m, box, buttons: r.pad.kids, tap: (b) => b.on.pointerdown({ preventDefault() {} }), result: () => result };
  pick?.(ret);
  delete globalThis.document;
  return ret;
}

test('손전등 숲: outside the light every animal is the same shadow with eyes', () => {
  assert.doesNotMatch(SHADE, /<img|\.png/);
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 10; seed++) {
    const { box, m } = play(level, seed);
    const night = box.kids.find((k) => k.cls.has('dark-night'));
    assert.ok(night, 'a shadow layer');
    const shades = night.kids;
    assert.equal(shades.length, m.counts.reduce((a, b) => a + b, 0));
    for (const s of shades) assert.equal(s.html, SHADE);
    // the lit animals sit under the darkness, the shadows above it
    const kids = box.kids;
    assert.ok(kids.indexOf(night) > kids.findIndex((k) => k.cls.has('lamp')));
  }
});

test('손전등 숲: answering lights the forest and shows how many of each kind', () => {
  for (const right of [true, false]) for (let seed = 1; seed <= 10; seed++) {
    const { m, box, buttons } = play(4, seed, (g) => {
      const b = g.buttons.find((x) => (x.html === sprite(g.m.answer, 46)) === right);
      g.tap(b);
      assert.equal(g.result(), right ? 'right' : 'wrong');
      assert.ok(b.cls.has(right ? 'dark-ans' : 'dark-bad'));
    });
    assert.ok(box.cls.has('dark-open'));
    for (const b of buttons) {
      const i = m.kinds.findIndex((k) => b.html === sprite(k, 46));
      assert.equal(b.text, `×${m.counts[i]}`);
      assert.equal(b.cls.has('dark-ans'), m.kinds[i] === m.answer);
    }
  }
});
