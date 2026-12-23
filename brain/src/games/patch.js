// 지각 · 빈 조각 찾기: a picture cut into jigsaw pieces has one piece missing. Pick the piece whose
// shape (tabs and blanks) and picture both fit the hole; it flies in and snaps into place.
import { h, btn } from '../ui.js';
import { int, pick, shuffle } from '../rand.js';

const O = '#2a1d48'; // outline, as in art.js
const W = 300; // the picture's view box is W × W

// A scene is a list of shapes drawn in order (later on top):
//   c circle {x y r}, e ellipse {x y rx ry a°}, r rect {x y w h rx a°}, p polygon {pts}
//   f fill ('none' = outline only), s:0 no outline, o opacity (see-through shapes are left out of the check)
const c = (x, y, r, f, more) => ({ t: 'c', x, y, r, f, ...more });
const e = (x, y, rx, ry, f, more) => ({ t: 'e', x, y, rx, ry, a: 0, f, ...more });
const r = (x, y, w, h, f, more) => ({ t: 'r', x, y, w, h, rx: 0, a: 0, f, ...more });
const p = (pts, f, more) => ({ t: 'p', pts, f, ...more });
const star = (x, y, R, f, more) => p(Array.from({ length: 10 }, (_, i) => {
  const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? R * 0.45 : R;
  return [x + d * Math.cos(a), y + d * Math.sin(a)];
}), f, more);
const flower = (x, y, R, f) => [0, 1, 2, 3, 4].map((i) => c(x + R * Math.cos(i * 1.2566), y + R * Math.sin(i * 1.2566), R * 0.72, f)).concat(c(x, y, R * 0.6, '#ffd23f'));

// Colours a recoloured piece may take (the subtle trap on high levels).
export const COLORS = ['#ec4a32', '#ffd23f', '#3a6fe0', '#58c561', '#ff9ec0', '#9b4fd6', '#ff9a3c', '#56b8f0', '#fbf7ee', '#a8744a'];

const SCENES = {
  house(rng, j) {
    const wall = pick(rng, ['#fbf7ee', '#ffd9e6', '#fff0b0']), roof = pick(rng, ['#ec4a32', '#3a6fe0', '#9b4fd6']);
    const hx = 70 + j(14), tx = 232 + j(10);
    return [r(0, 0, W, W, '#9edcff', { s: 0 }),
      c(58 + j(12), 56 + j(8), 26, '#ffd23f'),
      e(205 + j(10), 58, 34, 16, '#fff', { s: 0 }), e(228 + j(10), 46, 22, 18, '#fff', { s: 0 }),
      e(236, 248, 150, 72, '#7ed46a'),
      r(-4, 226, W + 8, 80, '#58c561'),
      p([[hx + 42, 236], [hx + 72, 236], [hx + 92, 304], [hx + 22, 304]], '#f2d48a'),
      r(hx + 78, 90, 18, 40, '#a8744a'),
      r(hx, 140, 112, 96, wall),
      p([[hx - 12, 146], [hx + 56, 86], [hx + 124, 146]], roof),
      r(hx + 41, 182, 30, 54, '#6e4528', { rx: 6 }), c(hx + 64, 210, 3, '#ffd23f', { s: 0 }),
      r(hx + 12, 160, 22, 22, '#56b8f0', { rx: 4 }), r(hx + 78, 160, 22, 22, '#56b8f0', { rx: 4 }),
      r(tx - 9, 170, 18, 66, '#a8744a'),
      c(tx - 18, 166, 24, '#3fa34a'), c(tx + 2, 144, 34, '#3fa34a'),
      c(tx - 8, 138, 6, '#ec4a32'), c(tx + 16, 158, 6, '#ec4a32'), c(tx + 4, 120, 5, '#ec4a32'),
      ...flower(30 + j(6), 266, 9, '#ff9ec0'), ...flower(272 + j(6), 270, 8, '#9b4fd6')];
  },
  sea(rng, j) {
    const fish = pick(rng, ['#ff9a3c', '#ec4a32', '#ff9ec0']), fy = 118 + j(16), gx = 84 + j(12);
    return [r(0, 0, W, W, '#3b9be0', { s: 0 }), r(0, 0, W, 96, '#56b8f0', { s: 0 }),
      p([[60, 0], [96, 0], [40, 200], [20, 200]], '#fff', { s: 0, o: 0.18 }),
      e(150, 306, 196, 62, '#f2d48a'),
      p([[30, 300], [24, 252], [40, 214], [30, 178], [46, 146], [54, 178], [46, 214], [56, 252], [50, 300]], '#3fa34a'),
      p([[250, 300], [256, 256], [244, 222], [262, 192], [270, 222], [262, 256], [272, 300]], '#58c561'),
      e(236, 270, 38, 22, '#8a8fb0'),
      p([[196, fy], [228, fy - 22], [228, fy + 22]], fish),
      e(160, fy, 42, 27, fish), e(166, fy, 9, 25, '#fbf7ee'), c(136, fy - 6, 5, O, { s: 0 }),
      p([[gx - 26, 192], [gx - 48, 176], [gx - 48, 208]], '#ffd23f'),
      e(gx, 192, 30, 19, '#ffd23f'), c(gx + 16, 187, 4, O, { s: 0 }),
      star(150 + j(14), 262, 24, '#ec4a32'),
      c(118, 64, 8, '#bfe8ff'), c(130, 40, 6, '#bfe8ff'), c(112, 22, 5, '#bfe8ff')];
  },
  bug(rng, j) {
    const bx = 150 + j(14), by = 166 + j(10);
    return [r(0, 0, W, W, '#c9ef9e', { s: 0 }),
      ...flower(52 + j(6), 58, 15, '#ff9ec0'), ...flower(254, 252 + j(6), 14, '#9b4fd6'),
      e(150, 168, 126, 72, '#58c561', { a: -28 }),
      r(30, 165, 240, 6, '#3fa34a', { s: 0, a: -28 }),
      c(bx, by - 48, 22, O),
      c(bx - 8, by - 54, 4, '#fff', { s: 0 }), c(bx + 8, by - 54, 4, '#fff', { s: 0 }),
      c(bx, by, 46, '#ec4a32'),
      r(bx - 2, by - 44, 4, 88, O, { s: 0 }),
      c(bx - 22, by - 14, 9, O, { s: 0 }), c(bx + 22, by - 14, 9, O, { s: 0 }),
      c(bx - 20, by + 20, 8, O, { s: 0 }), c(bx + 20, by + 20, 8, O, { s: 0 }),
      c(236, 86, 9, '#bfe8ff'), c(74, 232, 7, '#bfe8ff')];
  },
  cake(rng, j) {
    const top = pick(rng, ['#ff9ec0', '#9b4fd6', '#58c561']), cx = 150 + j(10);
    return [r(0, 0, W, W, '#ffe0ea', { s: 0 }),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => r(i * 40, 0, 20, W, '#ffcadb', { s: 0 })),
      ...[0, 1, 2, 3, 4, 5].map((i) => p([[i * 50, -2], [i * 50 + 50, -2], [i * 50 + 25, 26]], COLORS[[0, 1, 2, 3, 6, 5][i]])),
      e(40 + j(6), 78, 24, 30, '#3a6fe0'), r(39, 108, 2, 80, O, { s: 0 }),
      e(262 + j(6), 96, 22, 28, '#ffd23f'), r(261, 124, 2, 70, O, { s: 0 }),
      r(-4, 240, W + 8, 64, '#a8744a'),
      e(cx, 240, 112, 16, '#fff'),
      r(cx - 86, 170, 172, 70, '#fbf7ee', { rx: 10 }), r(cx - 86, 196, 172, 14, '#ec4a32', { s: 0 }),
      r(cx - 66, 120, 132, 56, top, { rx: 10 }),
      r(cx - 38, 78, 10, 42, '#3a6fe0'), r(cx - 5, 72, 10, 48, '#ffd23f'), r(cx + 28, 78, 10, 42, '#58c561'),
      e(cx - 33, 68, 6, 10, '#ff9a3c'), e(cx, 62, 6, 10, '#ff9a3c'), e(cx + 33, 68, 6, 10, '#ff9a3c'),
      c(cx - 44, 132, 10, '#ec4a32'), c(cx + 44, 132, 10, '#ec4a32')];
  },
  space(rng, j) {
    const ship = pick(rng, ['#ec4a32', '#3a6fe0', '#9b4fd6']), rx = 150 + j(16);
    return [r(0, 0, W, W, '#2a3a7a', { s: 0 }),
      ...Array.from({ length: 12 }, () => star(int(rng, 10, 290), int(rng, 10, 290), int(rng, 5, 9), '#ffd23f', { s: 0 })),
      c(232 + j(8), 70, 36, '#ff9a3c'), e(232, 70, 58, 14, 'none', { a: -15 }), r(204, 52, 56, 8, '#ec4a32', { s: 0, a: -15 }),
      c(58 + j(8), 238, 32, '#e8e4f0'), c(48, 230, 7, '#c9c4dc', { s: 0 }), c(68, 250, 9, '#c9c4dc', { s: 0 }),
      p([[rx - 14, 206], [rx, 252], [rx + 14, 206]], '#ff9a3c'), p([[rx - 7, 206], [rx, 232], [rx + 7, 206]], '#ffd23f', { s: 0 }),
      p([[rx - 26, 168], [rx - 50, 214], [rx - 20, 204]], ship), p([[rx + 26, 168], [rx + 50, 214], [rx + 20, 204]], ship),
      e(rx, 148, 30, 64, '#fbf7ee'),
      c(rx, 132, 13, '#56b8f0'), r(rx - 3, 180, 6, 30, ship, { s: 0 })];
  },
  snow(rng, j) {
    const scarf = pick(rng, ['#ec4a32', '#3a6fe0', '#58c561']), sx = 150 + j(16);
    return [r(0, 0, W, W, '#bfe2ff', { s: 0 }),
      p([[40, 70], [6, 190], [74, 190]], '#3fa34a'), r(34, 190, 12, 30, '#a8744a'),
      p([[262, 96], [226, 206], [298, 206]], '#3fa34a'), r(256, 206, 12, 24, '#a8744a'),
      e(150, 304, 200, 84, '#fbf7ee'),
      c(sx, 204, 50, '#fff'), c(sx, 124, 36, '#fff'),
      r(sx - 34, 152, 68, 12, scarf, { rx: 6 }), r(sx + 12, 152, 14, 36, scarf, { rx: 5 }),
      r(sx - 26, 80, 52, 12, O, { rx: 3 }), r(sx - 18, 46, 36, 38, O, { rx: 4 }), r(sx - 18, 70, 36, 7, scarf, { s: 0 }),
      c(sx - 12, 118, 4, O, { s: 0 }), c(sx + 12, 118, 4, O, { s: 0 }), p([[sx - 3, 128], [sx + 22, 134], [sx - 3, 138]], '#ff9a3c'),
      c(sx, 188, 5, O, { s: 0 }), c(sx, 210, 5, O, { s: 0 }),
      ...[[84, 40], [200, 30], [120, 90], [236, 150], [70, 140], [186, 76]].map(([x, y]) => c(x + j(8), y, 5, '#fff', { s: 0 }))];
  },
};
export const SCENE_IDS = Object.keys(SCENES);

// --- hit test: the colour at a point, from the topmost solid shape there ---
function inside(s, x, y) {
  if (s.a) { // undo the shape's rotation about its centre
    const [cx, cy] = s.t === 'r' ? [s.x + s.w / 2, s.y + s.h / 2] : [s.x, s.y], a = (-s.a * Math.PI) / 180;
    [x, y] = [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];
  }
  if (s.t === 'c') return (x - s.x) ** 2 + (y - s.y) ** 2 <= s.r ** 2;
  if (s.t === 'e') return ((x - s.x) / s.rx) ** 2 + ((y - s.y) / s.ry) ** 2 <= 1;
  if (s.t === 'r') return x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h;
  let hit = false;
  for (let i = 0, k = s.pts.length - 1; i < s.pts.length; k = i++) {
    const [xi, yi] = s.pts[i], [xk, yk] = s.pts[k];
    if (yi > y !== yk > y && x < ((xk - xi) * (y - yi)) / (yk - yi) + xi) hit = !hit;
  }
  return hit;
}
function top(scene, x, y) {
  for (let i = scene.length - 1; i >= 0; i--) if (scene[i].f !== 'none' && !scene[i].o && inside(scene[i], x, y)) return i;
  return 0;
}

// The picture is checked on a grid of 7 × 7 points per cell; mirrored points land on the same grid.
// Edges go [top, right, bottom, left]: +1 tab out, -1 blank in, 0 flat. A piece's points skip the bites its blanks take out.
const DOTS = Array.from({ length: 49 }, (_, i) => [i % 7, Math.floor(i / 7)]);
const solid = (i, k, [t, ri, b, l]) => !((t < 0 && k < 2 && i > 1 && i < 5) || (ri < 0 && i > 4 && k > 1 && k < 5)
  || (b < 0 && k > 4 && i > 1 && i < 5) || (l < 0 && i < 2 && k > 1 && k < 5));

// What a choice shows: its outline and the colours inside it.
// A choice is { e: edges, at: {x, y} cell its picture comes from, flip: mirrored?, tint: {i, f} | null }.
const looks = new WeakMap();
export function look(m, ch) {
  if (!looks.has(ch)) {
    const G = m.n * 7, colors = DOTS.filter(([i, k]) => solid(i, k, ch.e)).map(([i, k]) => {
      const s = m.dots[(ch.at.y * 7 + k) * G + ch.at.x * 7 + (ch.flip ? 6 - i : i)];
      return ch.tint?.i === s ? ch.tint.f : m.scene[s].f;
    });
    looks.set(ch, { e: ch.e.join(), colors });
  }
  return looks.get(ch);
}
// How many points differ (Infinity when the outlines differ).
export function gap(m, a, b) {
  const A = look(m, a), B = look(m, b);
  return A.e !== B.e ? Infinity : A.colors.filter((x, i) => x !== B.colors[i]).length;
}
export const NEAR = 8; // fewer differing points than this could read as the same piece
// Colours far enough apart to tell at a glance (white and cream, yellow and orange are not).
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])) >= 140;
// A hole worth looking at: no colour covers more than 60% of it and a third colour is more than a thin line.
export function busy(colors) {
  const n = Object.values(colors.reduce((o, c) => ({ ...o, [c]: (o[c] ?? 0) + 1 }), {})).sort((a, b) => b - a);
  return n.length >= 3 && n[0] <= colors.length * 0.6 && n[2] >= 4;
}

export function make(level, rng) {
  const n = level < 5 ? 3 : 4, S = W / n, G = n * 7, count = level < 3 ? 3 : 4;
  const j = (a) => (rng() * 2 - 1) * a;
  const scene = SCENES[pick(rng, SCENE_IDS)](rng, j);
  const sign = () => (rng() < 0.5 ? 1 : -1);
  // hs[y][x]: edge above cell (x, y), +1 = the upper piece's tab points down; vs[y][x]: edge left of it, +1 = tab points right.
  const hs = Array.from({ length: n }, (_, y) => Array.from({ length: n }, () => (y ? sign() : 0)));
  const vs = Array.from({ length: n }, () => Array.from({ length: n }, (_, x) => (x ? sign() : 0)));
  const edges = (x, y) => [-hs[y][x], x < n - 1 ? vs[y][x + 1] : 0, y < n - 1 ? hs[y + 1][x] : 0, -vs[y][x]];
  const dots = Array.from({ length: G * G }, (_, i) => top(scene, ((i % G) + 0.5) * S / 7, (Math.floor(i / G) + 0.5) * S / 7));
  const m = { n, S, scene, hs, vs, dots };
  const cells = shuffle(rng, Array.from({ length: n * n }, (_, i) => ({ x: i % n, y: Math.floor(i / n) })));
  for (const hole of cells) {
    const he = edges(hole.x, hole.y), answer = { e: he, at: hole, flip: false, tint: null };
    if (!busy(look(m, answer).colors)) continue;
    const choices = [answer];
    const add = (ch) => { if (choices.length < count && choices.every((d) => gap(m, ch, d) >= NEAR)) choices.push(ch); };
    // Same picture, wrong shape: one edge turned the other way.
    const k = int(rng, 0, 3), we = [...he];
    we[k] = we[k] ? -we[k] : 1;
    const wrongShape = { ...answer, e: we };
    const mirror = { ...answer, flip: true };
    // Right shape, but a picture from elsewhere — the more alike, the harder (high levels take the closest).
    const others = cells.filter((o) => o !== hole).map((o) => ({ ...answer, at: o }))
      .map((ch) => [gap(m, ch, answer), ch]).filter(([g]) => g >= NEAR).sort((a, b) => a[0] - b[0]).map(([, ch]) => ch);
    const elsewhere = level < 7 ? others.slice(Math.floor(others.length / 2)) : others;
    // Right shape and place, one shape repainted in a clearly different colour. The shape must also show
    // outside the hole (beyond the reach of its tabs), so its real colour can be read off the picture.
    const seen = (i) => dots.filter((s, d) => s === i && (Math.abs((d % G) - hole.x * 7 - 3) > 5 || Math.abs(Math.floor(d / G) - hole.y * 7 - 3) > 5)).length;
    const own = DOTS.filter(([i, k]) => solid(i, k, he)).map(([i, k]) => dots[(hole.y * 7 + k) * G + hole.x * 7 + i]);
    const big = [...new Set(own)].filter((i) => i > 0 && own.filter((s) => s === i).length >= NEAR && seen(i) >= 4);
    const paint = big.length && pick(rng, big), hues = paint ? COLORS.filter((f) => far(f, scene[paint].f)) : [];
    const tinted = hues.length ? { ...answer, tint: { i: paint, f: pick(rng, hues) } } : null;
    const plan = level < 3 ? [elsewhere[0], wrongShape] : level < 6 ? [wrongShape, mirror, elsewhere[0]] : [mirror, tinted, level < 8 ? wrongShape : elsewhere[0]];
    for (const ch of plan) if (ch) add(ch);
    for (const ch of [...elsewhere, wrongShape, ...others]) add(ch);
    if (choices.length === count) return { ...m, hole: answer, answer, choices: shuffle(rng, choices) };
  }
  return make(level, rng); // no cell worked: draw a new picture
}

// --- drawing ---
const LINE = `stroke="${O}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
function shape(s, tint) {
  const f = tint ?? s.f, paint = `fill="${f}"${s.s === 0 ? '' : ' ' + LINE}${s.o ? ` opacity="${s.o}"` : ''}`;
  const rot = s.a ? ` transform="rotate(${s.a} ${s.t === 'r' ? `${s.x + s.w / 2} ${s.y + s.h / 2}` : `${s.x} ${s.y}`})"` : '';
  if (s.t === 'c') return `<circle cx="${s.x}" cy="${s.y}" r="${s.r}" ${paint}/>`;
  if (s.t === 'e') return `<ellipse cx="${s.x}" cy="${s.y}" rx="${s.rx}" ry="${s.ry}" ${paint}${rot}/>`;
  if (s.t === 'r') return `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.rx}" ${paint}${rot}/>`;
  return `<polygon points="${s.pts.map((q) => q.map((v) => +v.toFixed(1)).join(',')).join(' ')}" ${paint}/>`;
}
const art = (scene, tint) => scene.map((s, i) => shape(s, tint?.i === i ? tint.f : null)).join('');

// One jigsaw edge from P to Q (the pen is at P), bulging along normal N by sign s.
const TAB = [[0.36, 0], [0.42, 0, 0.45, 0.05, 0.41, 0.1], [0.36, 0.18, 0.38, 0.28, 0.5, 0.28], [0.62, 0.28, 0.64, 0.18, 0.59, 0.1], [0.55, 0.05, 0.58, 0, 0.64, 0], [1, 0]];
function edge([px, py], [qx, qy], [nx, ny], s, S) {
  if (!s) return `L${qx} ${qy}`;
  const at = (u, v) => `${+(px + u * (qx - px) + v * s * S * nx).toFixed(2)} ${+(py + u * (qy - py) + v * s * S * ny).toFixed(2)}`;
  return TAB.map((q) => (q.length === 2 ? `L${at(...q)}` : `C${at(q[0], q[1])} ${at(q[2], q[3])} ${at(q[4], q[5])}`)).join('');
}
function outline(x, y, S, [t, ri, b, l]) {
  const A = [x, y], B = [x + S, y], C = [x + S, y + S], D = [x, y + S];
  return `M${x} ${y}${edge(A, B, [0, -1], t, S)}${edge(B, C, [1, 0], ri, S)}${edge(C, D, [0, 1], b, S)}${edge(D, A, [-1, 0], l, S)}Z`;
}

let uid = 0;
// A choice drawn with its square's corner at (ox, oy) in picture units.
function piece(m, ch, ox, oy, cls = '') {
  const S = m.S, id = `pt${++uid}`, d = outline(ox, oy, S, ch.e);
  const move = `translate(${ox - ch.at.x * S} ${oy - ch.at.y * S})`;
  const tf = ch.flip ? `translate(${2 * ox + S} 0) scale(-1 1) ${move}` : move;
  return `<g class="${cls}"><clipPath id="${id}"><path d="${d}"/></clipPath>
    <g clip-path="url(#${id})"><g transform="${tf}">${art(m.scene, ch.tint)}</g></g>
    <path d="${d}" fill="none" stroke="${O}" stroke-width="4" stroke-linejoin="round"/></g>`;
}
const PAD = 0.31; // room around a piece's square for its tabs and outline, in squares
const pieceSvg = (m, ch) => {
  const t = m.S * PAD;
  return `<svg viewBox="${-t} ${-t} ${m.S + 2 * t} ${m.S + 2 * t}">${piece(m, ch, 0, 0)}</svg>`;
};
function board(m) {
  const { n, S, hs, vs, hole } = m;
  let cuts = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (y) cuts += `M${x * S} ${y * S}${edge([x * S, y * S], [(x + 1) * S, y * S], [0, 1], hs[y][x], S)}`;
    if (x) cuts += `M${x * S} ${y * S}${edge([x * S, y * S], [x * S, (y + 1) * S], [1, 0], vs[y][x], S)}`;
  }
  const d = outline(hole.at.x * S, hole.at.y * S, S, hole.e);
  return `<svg viewBox="0 0 ${W} ${W}"><defs><clipPath id="ptframe"><rect width="${W}" height="${W}" rx="14"/></clipPath></defs>
    <g clip-path="url(#ptframe)">${art(m.scene)}<path d="${cuts}" fill="none" stroke="#2a1d48" stroke-opacity=".28" stroke-width="1.6"/>
    <path class="pt-hole" d="${d}" fill="#1b1233" stroke="#fff" stroke-width="2.5" stroke-dasharray="7 6" stroke-linejoin="round"/></g></svg>`;
}

const THUMB = (() => {
  const hole = outline(24, 38, 32, [1, 1, 0, -1]), bit = outline(56, 10, 32, [1, 1, 0, -1]), ink = `stroke="${O}" stroke-width="3.5" stroke-linejoin="round"`;
  return `<svg viewBox="0 0 100 100"><rect x="4" y="12" width="76" height="76" rx="12" fill="#9edcff" stroke="${O}" stroke-width="4"/>
  <circle cx="22" cy="30" r="8" fill="#ffd23f" ${ink}/>
  <path d="M6 68q22-16 44-8t28 2v14q0 10-10 10H16q-10 0-10-10z" fill="#58c561" ${ink}/>
  <path d="${hole}" fill="#1b1233" ${ink}/>
  <g transform="rotate(12 72 26)"><clipPath id="ptthumb"><path d="${bit}"/></clipPath>
  <g clip-path="url(#ptthumb)"><rect x="40" y="0" width="60" height="60" fill="#9edcff"/><path d="M40 36q16-6 30-3t30-1v30H40z" fill="#58c561" ${ink}/></g>
  <path d="${bit}" fill="none" ${ink}/></g></svg>`;
})();

export default {
  id: 'patch', cat: 'perception', name: '빈 조각 찾기', who: 'cat',
  thumb: THUMB,
  desc: '그림의 빈 곳에 딱 맞는 조각 고르기',
  line: '빈 곳에 맞는 조각은<br>어느 것일까?', hint: '구멍의 모양과 둘레 그림을 함께 보세요',
  round(rd) {
    const m = make(rd.level, rd.rng);
    rd.pad.className = `pad pt-tray${m.choices.length > 3 ? ' pt-four' : ''}`;
    let flyer = null, moving = false;
    const buttons = m.choices.map((ch) => btn(pieceSvg(m, ch), (b) => choose(ch, b)));
    rd.pad.append(...buttons); // the tray first: the picture takes the room that is left
    const size = Math.max(160, Math.min(rd.stage.clientWidth - 8, rd.stage.clientHeight - 56, 340));
    const frame = h('div.pt-board', { style: { width: `${size}px`, height: `${size}px` }, html: board(m) });
    rd.stage.append(h('div.q', {}, '빈 곳에 맞는 조각은?'), frame);

    // The picked piece flies from the tray to the hole, then snaps in (right) or is knocked out (wrong).
    function choose(ch, b) {
      if (moving || !rd.live) return;
      moving = true;
      buttons.forEach((x) => (x.disabled = true));
      b.classList.add('pt-gone');
      const pic = frame.firstElementChild, k = pic.getBoundingClientRect().width / W, t = m.S * PAD;
      const from = b.firstElementChild.getBoundingClientRect(), box = pic.getBoundingClientRect();
      const to = { left: box.left + (m.hole.at.x * m.S - t) * k, top: box.top + (m.hole.at.y * m.S - t) * k, size: (m.S + 2 * t) * k };
      flyer = h('div.pt-fly', { style: { left: `${to.left}px`, top: `${to.top}px`, width: `${to.size}px`, height: `${to.size}px` }, html: pieceSvg(m, ch) });
      document.body.append(flyer);
      const s0 = from.width / to.size;
      flyer.animate([
        { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${s0})` },
        { transform: 'translate(-6%, calc(-6% - 10px)) scale(1.12) rotate(-4deg)', offset: 0.75 },
        { transform: 'none' },
      ], { duration: 280, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      rd.after(280, () => {
        flyer.remove();
        flyer = null;
        const ok = ch === m.answer;
        pic.insertAdjacentHTML('beforeend', piece(m, ch, m.hole.at.x * m.S, m.hole.at.y * m.S, ok ? 'pt-snap' : 'pt-bad'));
        if (ok) {
          frame.classList.add('pt-done');
          frame.append(...Array.from({ length: 8 }, (_, i) => h('i.pt-spark', { style: {
            left: `${((m.hole.at.x + 0.5) * m.S) * k}px`, top: `${((m.hole.at.y + 0.5) * m.S) * k}px`, '--a': `${i * 45 + 20}deg`,
          } })));
          rd.right();
        } else {
          buttons[m.choices.indexOf(m.answer)].classList.add('pt-hint');
          rd.wrong();
        }
      });
    }
    return () => flyer?.remove();
  },
};
