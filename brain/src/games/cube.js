// 분석 · 블록 세기: count every block on the turntable, hidden ones too — or, from level 4, find the
// same shape among four. Drag the model or the dial under it to turn it and look behind.
import { h, btn } from '../ui.js';
import { rotate, count } from '../iso.js';
import { int, pick, shuffle } from '../rand.js';

const INK = '#2a1d48';
const TOP = '#9af0ff', LIT = '#3fcfe0', DIM = '#13808f'; // top face; sides facing the light / facing away
export const START = 30, PITCH = 34; // degrees: the first view; the dial turns half a turn either way
const RANGE = 180, TILT = [18, 72]; // dragging up or down looks from lower or higher

const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => {
  const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16);
  return Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
}).join('');

// The cubes of a height map turned `yaw` degrees about the vertical axis and seen from `pitch` degrees
// above, as screen polygons [points, fill] in painting order. Only faces that touch the air are kept;
// cubes go back to front (loop direction follows the view), which is a correct painter order on a grid.
const rad = (d) => (d * Math.PI) / 180;
const SIDES = [ // [outward normal x, y, four corners as offsets from the cube's corner]
  [1, 0, [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]],
  [-1, 0, [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]]],
  [0, 1, [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]]],
  [0, -1, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
];
function project(map, yaw, pitch, S) {
  const n = map.length, w = map[0].length, cx = w / 2, cy = n / 2;
  const SP = Math.sin(rad(pitch)), CP = Math.cos(rad(pitch)), c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw));
  const H = (x, y) => map[y]?.[x] ?? 0;
  const P = (x, y, z) => {
    const X = (x - cx) * c - (y - cy) * s, Y = (x - cx) * s + (y - cy) * c;
    return [X * S, (Y * SP - z * CP) * S];
  };
  const faces = [];
  const xs = [...Array(w).keys()], ys = [...Array(n).keys()];
  if (s < 0) xs.reverse();
  if (c < 0) ys.reverse();
  for (const x of xs) for (const y of ys) for (let z = 0; z < H(x, y); z++) {
    for (const [nx, ny, quad] of SIDES) {
      if (nx * s + ny * c <= 1e-6 || H(x + nx, y + ny) > z) continue; // facing away, or against a neighbour
      const lightness = (1 - (nx * c - ny * s)) / 2; // faces turned left catch the light
      faces.push([quad.map(([dx, dy, dz]) => P(x + dx, y + dy, z + dz)), mix(DIM, LIT, lightness)]);
    }
    if (z === H(x, y) - 1) faces.push([[[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]].map((q) => P(...q)), TOP]);
  }
  return { P, faces, SP };
}

// The whole model on a round turntable. The frame fits every pitch in `tilt`, so the model keeps its
// size while it tilts.
export function model(map, yaw = START, { size = 30, pitch = PITCH, tilt = [pitch, pitch] } = {}) {
  const n = map.length, w = map[0].length, S = size;
  const { P, faces, SP } = project(map, yaw, pitch, S);
  const pt = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const R = Math.hypot(w / 2, n / 2) + 0.5, rx = R * S, ry = R * SP * S, T = 0.32 * S;

  let out = `<path d="M${-rx},0A${rx},${ry} 0 0 0 ${rx},0v${T}A${rx},${ry} 0 0 1 ${-rx},${T}Z" fill="#232b52"/>`
    + `<ellipse rx="${rx}" ry="${ry}" fill="#3d4a80"/><g stroke="#56659e" stroke-width="${S * 0.04}">`;
  for (let i = 0; i <= w; i++) out += `<path d="M${pt(P(i, 0, 0))}L${pt(P(i, n, 0))}"/>`;
  for (let j = 0; j <= n; j++) out += `<path d="M${pt(P(0, j, 0))}L${pt(P(w, j, 0))}"/>`;
  out += '</g>';
  for (const [pts, fill] of faces) out += `<polygon points="${pts.map(pt).join(' ')}" fill="${fill}"/>`;

  const zMax = Math.max(1, ...map.flat()), pad = S * 0.12;
  let top = 0;
  for (let p = tilt[0]; p <= tilt[1]; p += 2) top = Math.max(top, (zMax * Math.cos(rad(p)) + R * Math.sin(rad(p))) * S);
  const bottom = R * Math.sin(rad(tilt[1])) * S + T;
  return `<svg viewBox="${(-rx - pad).toFixed(1)} ${(-top - pad).toFixed(1)} ${(2 * (rx + pad)).toFixed(1)} ${(top + bottom + 2 * pad).toFixed(1)}" width="100%" height="100%">`
    + `<g stroke="${INK}" stroke-width="${S * 0.085}" stroke-linejoin="round">${out}</g></svg>`;
}

// What a card shows, sampled every 2 units on a fixed grid: which fill is seen at each point (painter
// order, last wins; 0 is nothing). Two cards look alike when few samples differ; a cube's top face
// covers about 125 samples.
const HALF = 130, GRID = HALF, FILLS = []; // ±130 units holds a 3×3 card up to 3 high; the card angle has three fills
function look(map) {
  const seen = new Uint8Array(GRID * GRID);
  for (const [pts, fill] of project(map, START, PITCH, 30).faces) {
    const id = FILLS.indexOf(fill) + 1 || FILLS.push(fill);
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    for (let x = Math.ceil(Math.min(...xs) / 2) * 2; x <= Math.max(...xs); x += 2) {
      for (let y = Math.ceil(Math.min(...ys) / 2) * 2; y <= Math.max(...ys); y += 2) {
        let pos = 0, neg = 0; // inside a convex quad: on the same side of all four edges
        for (let i = 0; i < 4; i++) {
          const p = pts[i], q = pts[(i + 1) % 4], v = (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
          if (v > 0) pos++; else if (v < 0) neg++;
        }
        if ((!pos || !neg) && Math.abs(x) < HALF && Math.abs(y) < HALF) seen[((y + HALF) / 2) * GRID + (x + HALF) / 2] = id;
      }
    }
  }
  return seen;
}
function differ(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d;
}
export const unlike = (a, b) => differ(look(a), look(b));
export const CLEAR = 300; // a wrong card differs from every side of the right shape by over two cube tops

const key = (m) => JSON.stringify(m);
// Same solid seen from another side: one of its four quarter turns.
export const same = (a, b) => [0, 1, 2, 3].some((k) => key(turn(a, k)) === key(b));
const turn = (m, k) => (k ? turn(rotate(m), k - 1) : m);

function heights(rng, n, max) {
  for (;;) {
    const map = Array.from({ length: n }, () => Array.from({ length: n }, () => int(rng, 0, max)));
    if (count(map) >= 3 && map.flat().filter(Boolean).length >= 2) return map;
  }
}

// Shapes that look close: the mirror image, one block moved, one block added or taken away.
function lookalikes(rng, map, max) {
  const n = map.length, cells = shuffle(rng, map.flat().map((_, i) => [i % n, Math.floor(i / n)]));
  const edit = (f) => { const m = map.map((row) => [...row]); f(m); return m; };
  const out = [map.map((row) => [...row].reverse())];
  for (const [x, y] of cells) {
    if (map[y][x] > 0) {
      const [tx, ty] = cells.find(([u, v]) => (u !== x || v !== y) && map[v][u] < max) ?? [];
      if (tx != null) out.push(edit((m) => { m[y][x]--; m[ty][tx]++; }));
      out.push(edit((m) => { m[y][x]--; }));
    }
    if (map[y][x] < max) out.push(edit((m) => { m[y][x]++; }));
  }
  return out;
}

export function make(level, rng) {
  if (level >= 4 && rng() < 0.35) {
    const max = level < 8 ? 2 : 3;
    for (;;) {
      const map = heights(rng, 3, max);
      if (map.flat().filter(Boolean).length < 4) continue;
      // Each choice shows from a random side, so the way it faces gives nothing away. A wrong one
      // must also look different from every side of the right shape: a change hidden behind other
      // blocks on the card would make it the same picture.
      const sides = [0, 1, 2, 3].map((k) => turn(map, k)), views = sides.map(look);
      const turns = [1, 2, 3].filter((k) => key(sides[k]) !== key(map)); // never the model's own first view
      if (!turns.length) continue;
      const picks = [{ map: sides[pick(rng, turns)], right: true }];
      for (const m of shuffle(rng, lookalikes(rng, map, max))) {
        if (picks.length === 4) break;
        const shown = turn(m, int(rng, 0, 3));
        if (count(m) < 3 || m.flat().filter(Boolean).length < 2 || picks.some((p) => same(p.map, m))) continue;
        const seen = look(shown);
        if (views.every((v) => differ(v, seen) >= CLEAR)) picks.push({ map: shown, right: false });
      }
      if (picks.length < 4) continue;
      const choices = shuffle(rng, picks);
      return { kind: 'shape', map, choices: choices.map((ch) => ch.map), answer: choices.findIndex((ch) => ch.right) };
    }
  }
  const n = level < 4 ? 2 : level < 7 ? 3 : 4, max = level < 3 ? 2 : level < 8 ? 3 : 4;
  const map = heights(rng, n, max), total = count(map);
  const opts = new Set([total]);
  for (const d of shuffle(rng, [-3, -2, -1, 1, 2, 3])) if (opts.size < 4 && total + d > 0) opts.add(total + d);
  return { kind: 'count', map, answer: total, choices: [...opts].sort((a, b) => a - b) };
}

const ARROWS = `<svg viewBox="0 0 48 48"><g fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">`
  + '<path d="M14 18a12 12 0 0 1 20 0M34 30a12 12 0 0 1-20 0"/><path d="M28 17l6 1 1-6M20 31l-6-1-1 6"/></g></svg>';

export default {
  id: 'cube', cat: 'analysis', name: '블록 세기', who: 'raccoon',
  thumb: model([[2, 1], [1, 0]], 38),
  desc: '쌓인 블록이 모두 몇 개인지 세기',
  line: '블록이 모두 몇 개일까?<br>돌려 보면 숨은 블록도 보여!', hint: '블록을 끌거나 다이얼로 돌려요 · 같은 모양 찾기도 나와요',
  round(r) {
    const m = make(r.level, r.rng);
    let yaw = START - 40, pitch = PITCH, touched = false;
    const view = h('div.isobox.cube-view');
    const knob = h('i.cube-knob', { html: ARROWS });
    const dial = h('div.cube-dial.idle', {}, h('i.cube-track'), knob);
    const draw = () => {
      view.innerHTML = model(m.map, yaw, { pitch, tilt: TILT });
      dial.style.setProperty('--p', (yaw - START + RANGE) / (2 * RANGE));
    };
    const set = (v) => { yaw = Math.max(START - RANGE, Math.min(START + RANGE, v)); draw(); };
    draw();
    const grab = (el, onMove) => el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      touched = true;
      dial.classList.remove('idle');
      try { el.setPointerCapture(e.pointerId); } catch {} // synthetic events have no live pointer
      const move = onMove(e);
      const stop = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', stop); el.removeEventListener('pointercancel', stop); };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', stop);
      el.addEventListener('pointercancel', stop);
    });
    // Dragging the model turns it with the finger (sideways) and tilts it (up and down);
    // the dial maps its width to a whole turn.
    grab(view, (e) => {
      const x0 = e.clientX, y0 = e.clientY, yaw0 = yaw, pitch0 = pitch;
      return (ev) => {
        pitch = Math.max(TILT[0], Math.min(TILT[1], pitch0 + (ev.clientY - y0) * 0.4));
        set(yaw0 + (ev.clientX - x0) * 0.9);
      };
    });
    grab(dial, (e) => {
      const at = (ev) => { const b = dial.getBoundingClientRect(), k = 28; set(START - RANGE + 2 * RANGE * (ev.clientX - b.left - k) / (b.width - 2 * k)); };
      at(e);
      return at;
    });
    // A short swing at the start shows that it turns.
    let t = 0;
    r.frame((dt) => {
      if (touched) return false;
      t += dt;
      const k = Math.min(1, t / 0.7);
      set(START - 40 * (1 - k) ** 3);
      return k < 1;
    });

    r.stage.append(h('div.q', { html: m.kind === 'shape' ? '<b>같은 모양</b>을 찾아요' : '블록은 모두 <b>몇 개</b>?' }), view, dial);
    const buttons = [];
    const answer = (b, ok) => {
      if (!r.live) return;
      b.classList.add(ok ? 'yes' : 'nope');
      if (!ok) buttons[m.kind === 'shape' ? m.answer : m.choices.indexOf(m.answer)].classList.add('yes');
      view.classList.add(ok ? 'hop' : 'shake');
      ok ? r.right() : r.wrong();
    };
    m.choices.forEach((ch, i) => {
      const b = m.kind === 'shape'
        ? btn(model(ch), (el) => answer(el, i === m.answer), 'shape')
        : btn(String(ch), (el) => answer(el, ch === m.answer));
      buttons.push(b);
      r.pad.append(b);
    });
  },
};
