// Small DOM helpers shared by the screens and the minigames.

// h('div.cls', { style, onclick… }, children…) → element
export function h(tag, props = {}, ...kids) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(props ?? {})) {
    if (k === 'style' && typeof v === 'object') for (const [n, x] of Object.entries(v)) el.style.setProperty(n.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()), x);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
  return el;
}

// An element from an SVG/HTML string.
export function frag(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

// Game input reacts on touch-down (no click delay); a chunky game button.
export function btn(content, onTap, cls = '') {
  const b = h(`button.btn${cls ? '.' + cls : ''}`, { type: 'button' });
  if (typeof content === 'string' && content.trim().startsWith('<')) b.innerHTML = content;
  else b.append(content);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!b.disabled) onTap(b, e); });
  return b;
}
export const onTap = (el, fn) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(e); });

let audio = null;
// A short square-wave blip (8-bit feel). Silent if audio is unavailable.
export function tone(freq, ms = 160) {
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'square';
    o.frequency.value = freq;
    g.gain.value = 0.06;
    g.gain.setTargetAtTime(0, audio.currentTime + ms / 1000 * 0.7, 0.02);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + ms / 1000);
  } catch {}
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Korean particle after a word: josa('곰', '은', '는') → '곰은', josa('토끼', '은', '는') → '토끼는'.
export function josa(word, withFinal, without) {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return word + (c >= 0 && c <= 11171 && c % 28 ? withFinal : without);
}
