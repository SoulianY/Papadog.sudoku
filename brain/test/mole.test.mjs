import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../src/rand.js';
import mole, { make } from '../src/games/mole.js';

test('두더지 짝꿍: distinct decoys, speeds by level, half the pop-ups hold the target', () => {
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 60; seed++) {
    const m = make(level, seeded(seed * 31 + level));
    assert.ok(m.decoys.length >= 2 && new Set(m.decoys).size === m.decoys.length);
    assert.ok(!m.decoys.includes(m.target));
    assert.equal(m.gap, Math.max(300, 700 - 45 * level));
    assert.equal(m.up, Math.max(650, 1400 - 75 * level));
    assert.equal(m.odds, 0.5);
    assert.ok(m.up > m.gap);
  }
});

// A bare-bones DOM and clock, enough to run a round.
class Node {}
class El extends Node {
  constructor(tag) { super(); this.tag = tag; this.cls = new Set(); this.on = {}; this.kids = []; const el = this;
    this.classList = { add: (...c) => { for (const x of c) { if (x === 'up' && !el.cls.has('up')) el.hooks?.up(el); el.cls.add(x); } },
      remove: (...c) => { for (const x of c) { if (x === 'up' && el.cls.has('up')) el.hooks?.down(el); el.cls.delete(x); } }, contains: (x) => el.cls.has(x) };
    this.style = { setProperty() {} }; this.clientWidth = 360; this.clientHeight = 480; }
  set className(v) { this.cls = new Set(v.split(' ').filter(Boolean)); }
  get className() { return [...this.cls].join(' '); }
  setAttribute() {} addEventListener(k, f) { this.on[k] = f; } append(...k) { this.kids.push(...k); } remove() {}
  set innerHTML(v) { this.html = v; } get innerHTML() { return this.html ?? ''; }
}

// Plays one round. tapWhat(isTarget) decides whether the player taps a mole 120 ms after it comes up.
function play(level, seed, tapWhat) {
  let now = 0, misses = 0, hits = 0, ended = null, endedAt = 0, lastTarget = 0;
  const timers = [], lives = [], made = [];
  const hooks = { up: (el) => { el.t = now; el.tapped = false; }, down: (el) => { if (!el.tapped) lives.push(now - el.t); } };
  globalThis.Node = Node;
  globalThis.document = { createElement: (tag) => { const el = new El(tag); el.hooks = hooks; made.push(el); return el; } };
  const m = make(level, seeded(seed));
  const r = { stage: new El('div'), level, rng: seeded(seed), get live() { return !ended; },
    hit() { hits++; lastTarget = now; }, miss() { misses++; }, next() { ended = 'next'; endedAt = now; },
    after(ms, fn) { timers.push({ t: now + ms, fn }); } };
  mole.round(r);
  const field = made.filter((el) => el.cls.has('hole'));
  const isTarget = (el) => el.kids[0].kids[1].html.includes(`/${m.target}.png`);
  let slips = 0;
  hooks.down = ((d) => (el) => { if (!el.tapped && isTarget(el) && !el.cls.has('good')) { slips++; lastTarget = now; } d(el); })(hooks.down);
  while (!ended && now < 60000) {
    const end = now + 10;
    for (let tm; !ended && (tm = timers.filter((x) => x.t <= end).sort((a, b) => a.t - b.t)[0]);) { timers.splice(timers.indexOf(tm), 1); now = tm.t; tm.fn(); }
    now = end;
    for (const el of field) if (el.cls.has('up') && !el.cls.has('good') && !el.cls.has('bad') && !el.tapped && now - el.t >= 120 && tapWhat(isTarget(el))) {
      el.tapped = true; el.on.pointerdown({ preventDefault() {} });
    }
  }
  delete globalThis.document;
  return { m, ended, misses, hits, lives, slips, gapAfterLast: endedAt - lastTarget };
}

test('두더지 짝꿍: four targets a round, an untapped mole stays up its full time, no false misses', () => {
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 20; seed++) {
    const p = play(level, seed, (t) => t);
    assert.equal(p.ended, 'next', `level ${level} seed ${seed}: round ends`);
    assert.equal(p.misses, 0, `level ${level} seed ${seed}: no misses for a perfect player`);
    assert.equal(p.hits, 4);
    for (const t of p.lives) assert.equal(t, p.m.up, `level ${level} seed ${seed}: untapped mole lived ${t} ms, expected ${p.m.up}`);
    assert.ok(p.gapAfterLast <= 400, `level ${level} seed ${seed}: next round right after the last target (${p.gapAfterLast} ms)`);
  }
});

test('두더지 짝꿍: letting a target slip away is a miss; the round ends after the last one', () => {
  for (let level = 1; level <= 10; level++) for (let seed = 1; seed <= 20; seed++) {
    const p = play(level, seed, () => false);
    assert.equal(p.ended, 'next');
    assert.equal(p.hits, 0);
    assert.equal(p.misses, 4);
    assert.equal(p.slips, 4);
    assert.ok(p.gapAfterLast <= 400);
  }
});
