// View helpers: build elements, comic judgement pop-ups, sparkle bursts.
import { starburst } from '../art.js';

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

// Sparkle burst at x%, y%: star particles flying out plus a shock ring.
export function burst(stage, x, y, color = '#ffe14a', n = 8) {
  const b = el('div', 'burst', '<b class="ring"></b>', stage);
  b.style.left = x + '%';
  b.style.top = y + '%';
  b.style.color = color;
  for (let i = 0; i < n; i++) {
    const s = el('i', i % 2 ? 'dot' : '', '', b);
    s.style.setProperty('--a', (360 / n) * i + (i % 2 ? 12 : 0) + 'deg');
    s.style.setProperty('--d', (i % 2 ? 34 : 50) + 'px');
  }
  setTimeout(() => b.remove(), 520);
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
  e.classList.remove(cls);
  void e.offsetWidth;
  e.classList.add(cls);
  clearTimeout(e['_t' + cls]);
  e['_t' + cls] = setTimeout(() => e.classList.remove(cls), ms);
}
