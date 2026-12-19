// View helpers: build elements, comic judgement pop-ups, sparkle bursts.
export function el(tag, cls, html, parent) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  parent?.append(e);
  return e;
}

// A comic word (PERFECT!, GOOD! …) at x%, y% of the stage that pops and fades.
const WORD = { perfect: 'PERFECT!', good: 'GOOD!', miss: 'MISS', best: 'BEST SHOT!', fail: 'OOPS!', empty: 'MISS', bee: 'OUCH!', right: '○', wrong: '✕', timeout: 'TIME!', close: 'CLOSE!', far: 'FAR...', lock: '' };
export function word(stage, kind, x, y, text = WORD[kind] ?? kind, ms = 600) {
  const w = el('div', `word w-${kind}`, '', stage);
  w.textContent = text;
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

// Sparkle burst at x%, y%.
export function burst(stage, x, y, color = '#ffe14a', n = 8) {
  const b = el('div', 'burst', '', stage);
  b.style.left = x + '%';
  b.style.top = y + '%';
  for (let i = 0; i < n; i++) {
    const s = el('i', '', '', b);
    s.style.setProperty('--a', (360 / n) * i + 'deg');
    s.style.background = color;
  }
  setTimeout(() => b.remove(), 500);
}

// Short-lived class on an element (re-triggers its CSS animation).
export function flash(e, cls, ms) {
  e.classList.remove(cls);
  void e.offsetWidth;
  e.classList.add(cls);
  clearTimeout(e['_t' + cls]);
  e['_t' + cls] = setTimeout(() => e.classList.remove(cls), ms);
}
