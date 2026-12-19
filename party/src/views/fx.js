// View helpers: build elements, comic judgement pop-ups, sparkle bursts.
import { starburst } from '../art.js';

// One easing for every pop, punch and wipe.
export const EASE = 'cubic-bezier(.2, .9, .3, 1.25)';

export function el(tag, cls, html, parent) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  parent?.append(e);
  return e;
}

// Stage size, cached (a ResizeObserver keeps it fresh) so per-frame drawing never forces layout.
const sizes = new WeakMap();
export function size(stage) {
  let s = sizes.get(stage);
  if (!s) {
    s = { w: stage.clientWidth, h: stage.clientHeight };
    sizes.set(stage, s);
    new ResizeObserver(([e]) => { s.w = e.contentRect.width; s.h = e.contentRect.height; }).observe(stage);
  }
  return s;
}

// A comic word (PERFECT!, GOOD! …) at x%, y% of the stage that pops and fades.
// Drawn in two layers: the element itself is the dark outline, ::after (data-t) the gradient fill.
const WORD = { perfect: 'PERFECT!', good: 'GOOD!', miss: 'MISS', best: 'BEST SHOT!', fail: 'OOPS!', empty: 'MISS', bee: 'OUCH!', right: 'O', wrong: 'X', timeout: 'TIME!', close: 'CLOSE!', far: 'FAR...', lock: '' };
const BIG = new Set(['perfect', 'best']);
export function word(stage, kind, x, y, text = WORD[kind] ?? kind, ms = 600) {
  const w = el('div', `word w-${kind}`, BIG.has(kind) ? `<b class="wb">${starburst('#fff27a', '#ff9a1a', 16)}</b>` : '', stage);
  w.append(text);
  w.dataset.t = text;
  w.style.left = x + '%';
  w.style.top = y + '%';
  w.style.animationDuration = ms + 'ms';
  setTimeout(() => w.remove(), ms);
  return w;
}

// Points lost (−1, −1칸) floating up in red.
export function minus(stage, x, y, text = '−1') {
  const w = el('div', 'minus', '', stage);
  w.textContent = text;
  w.style.left = x + '%';
  w.style.top = y + '%';
  setTimeout(() => w.remove(), 600);
}

// Sparkle burst at x%, y%: star particles flying out plus a shock ring. big: a second ring and speed lines.
// down: only the lower half (aimed away from what is coming from above). Pooled: a few prebuilt bursts per
// parent are reused, so a hit never builds DOM; each piece is driven by WAAPI (transform/opacity only).
const pools = new WeakMap();
function pooled(parent) {
  let pool = (pools.get(parent) ?? []).filter((x) => x.e.parentNode === parent);
  pools.set(parent, pool);
  let b = pool.find((x) => !x.busy);
  if (!b) {
    if (pool.length >= 4) b = pool.reduce((a, x) => (x.at < a.at ? x : a));
    else {
      const e = el('div', 'burst', '<b class="ring"></b><b class="ring r2"></b>' + '<i></i>'.repeat(12) + '<u></u>'.repeat(10), parent);
      b = { e, busy: false, at: 0 };
      pool.push(b);
    }
  }
  return b;
}
export function burst(stage, x, y, color = '#ffe14a', n = 8, big = false, { down = false, delay = 0 } = {}) {
  const b = pooled(stage), e = b.e;
  b.busy = true; b.at = performance.now();
  e.getAnimations({ subtree: true }).forEach((a) => a.cancel());
  e.className = 'burst' + (big ? ' big' : '') + (down ? ' down' : '');
  e.style.left = x + '%';
  e.style.top = y + '%';
  e.style.color = color;
  const o = { duration: 500, delay, easing: 'cubic-bezier(.15,.8,.3,1)', fill: 'both' };
  const rings = e.querySelectorAll('.ring');
  rings[0].animate([{ transform: 'scale(.5)', opacity: 1 }, { transform: 'scale(4)', opacity: 0 }], { ...o, duration: 450 });
  rings[1].style.display = big ? '' : 'none';
  if (big) rings[1].animate([{ transform: 'scale(.5)', opacity: 1 }, { transform: 'scale(4.6)', opacity: 0 }], { ...o, duration: 550, delay: delay + 80 });
  const span = down ? 150 : 360, from = down ? 15 : 0;
  e.querySelectorAll('i').forEach((s, i) => {
    if (i >= n) { s.style.display = 'none'; return; }
    s.style.display = '';
    s.className = i % 2 ? 'dot' : '';
    const a = from + (span / (down ? Math.max(1, n - 1) : n)) * i + (i % 2 ? 8 : 0), d = (i % 2 ? 34 : 50) * (big ? 1.35 : 1);
    s.animate([{ transform: `rotate(${a}deg) translateX(0) scale(1)`, opacity: 1 }, { transform: `rotate(${a}deg) translateX(${d}px) scale(.3)`, opacity: 0 }], o);
  });
  e.querySelectorAll('u').forEach((s, i) => {
    const a = down ? 20 + i * 15.5 : i * 36 + 18;
    s.style.display = big ? '' : 'none';
    if (big) s.animate([{ transform: `rotate(${a}deg) translateX(12px) scaleX(.2)`, opacity: 1 }, { transform: `rotate(${a}deg) translateX(30px) scaleX(1)`, opacity: 0 }], { ...o, duration: 420 });
  });
  clearTimeout(b.t);
  b.t = setTimeout(() => { b.busy = false; }, 620 + delay);
}

// White flash over a viewfinder (opacity only). fromY: only below that line (% of its height).
export function flashOnce(vf, fromY = null) {
  let f = vf.querySelector(':scope > .wf');
  if (!f) f = el('i', 'wf', '', vf);
  f.style.top = fromY != null ? fromY + '%' : '0';
  f.getAnimations().forEach((a) => a.cancel());
  f.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 240, easing: 'ease-out' });
}

// Camera shake on the scene (backdrop + play layer only; cards and buttons stay put).
export function shake(stage, strong = false) {
  flash(stage, strong ? 'shake2' : 'shake', strong ? 320 : 240);
}

// Number that counts up to its value (results, game over). Writes data-t too, for the two-layer lettering.
export function countUp(e, to, ms = 600, pre = '', post = '') {
  const t0 = performance.now(), fmt = (n) => n.toLocaleString('en-US');
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms), v = Math.round(to * (1 - (1 - k) ** 3));
    const s = pre + fmt(v) + post;
    e.textContent = s;
    e.dataset.t = s;
    if (k < 1 && e.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Comic sound word (FLASH! CLICK! SPLAT!) that pops at a spot and fades.
export function sfx(stage, text, x, y, rot = 0, ms = 520) {
  const w = el('div', 'sfx', '', stage);
  w.textContent = text;
  w.dataset.t = text;
  w.style.left = x + '%';
  w.style.top = y + '%';
  w.style.setProperty('--r', rot + 'deg');
  setTimeout(() => w.remove(), ms);
}

// Short-lived class on an element (re-triggers its CSS animation).
export function flash(e, cls, ms) {
  if (e.classList.contains(cls)) {
    // Restart the class's CSS animations without forcing a layout.
    e.classList.add(cls);
    e.getAnimations({ subtree: true }).forEach((a) => { if (a.animationName) { a.currentTime = 0; a.play(); } });
  } else e.classList.add(cls);
  clearTimeout(e['_t' + cls]);
  e['_t' + cls] = setTimeout(() => e.classList.remove(cls), ms);
}
