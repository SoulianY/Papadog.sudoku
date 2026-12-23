// 지각 · 빈 조각 찾기: a mirror-pattern picture has a hole; pick the piece that fills it.
import { h, btn } from '../ui.js';
import { int, shuffle } from '../rand.js';

export const COLORS = ['#ec4a32', '#ffd23f', '#3a6fe0', '#58c561', '#fbf7ee', '#2a2140'];

// Pieces differ in at least NEAR of every 49 points (8/49, about 1 in 6): fewer could read as the same piece.
export const NEAR = 8 / 49;
export const near = (k) => Math.ceil(k * k * NEAR);
// How many cells of two pieces differ.
export const gap = (a, b) => a.flat().filter((c, i) => c !== b.flat()[i]).length;
// Colours far enough apart to tell at a glance (red and yellow are not).
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const far = (a, b) => Math.hypot(...rgb(COLORS[a]).map((v, i) => v - rgb(COLORS[b])[i])) >= 140;
// A hole worth looking at: no colour covers more than 60% of it.
export function busy(cells) {
  const n = Object.values(cells.reduce((o, c) => ({ ...o, [c]: (o[c] ?? 0) + 1 }), {}));
  return Math.max(...n) <= cells.length * 0.6;
}

// The picture is left-right symmetric, so the hole (kept on one side) can be read off the other side.
export function make(level, rng) {
  const n = level < 4 ? 6 : 8, k = level < 7 ? 2 : 3, colors = level < 3 ? 3 : level < 6 ? 4 : 5, need = near(k);
  const pic = Array.from({ length: n }, () => Array(n).fill(0));
  for (let y = 0; y < n; y++) for (let x = 0; x < n / 2; x++) pic[y][x] = pic[y][n - 1 - x] = int(rng, 0, colors - 1);
  const cut = (x0, y0) => Array.from({ length: k }, (_, y) => pic[y0 + y].slice(x0, x0 + k));
  const spots = [];
  for (let y = 0; y <= n - k; y++) for (let x = 0; x <= n - k; x++) if (x + k <= n / 2 || x >= n / 2) spots.push({ x, y });
  for (const { x: hx, y: hy } of shuffle(rng, spots)) {
    const answer = cut(hx, hy);
    if (!busy(answer.flat())) continue;
    const choices = [answer], painted = [];
    const add = (c) => { if (c && choices.length < 4 && choices.every((d) => gap(c, d) >= need)) choices.push(c); };
    add(answer.map((row) => [...row].reverse())); // mirrored: the classic trap
    // Repainted: enough cells changed to a clearly different colour of the picture.
    const paint = () => {
      const c = answer.map((row) => [...row]);
      for (const i of shuffle(rng, [...Array(k * k).keys()]).slice(0, need)) {
        const y = Math.floor(i / k), x = i % k, hues = [...Array(colors).keys()].filter((f) => far(f, c[y][x]));
        if (!hues.length) return null;
        c[y][x] = hues[int(rng, 0, hues.length - 1)];
      }
      painted.push(c);
      return c;
    };
    for (let t = 0; choices.length < 4 && t < 40; t++) add(t % 2 ? cut(int(rng, 0, n - k), int(rng, 0, n - k)) : paint());
    if (choices.length === 4) return { n, k, pic, hx, hy, answer, choices: shuffle(rng, choices), painted: painted.filter((c) => choices.includes(c)) };
  }
  return make(level, rng); // no spot worked: draw a new picture
}

const svg = (g, size, hole) => {
  const n = g.length, s = size / n;
  const gap = Math.max(1, s * 0.06), rr = s * 0.2;
  let out = `<rect width="${size}" height="${size}" rx="${rr * 1.5}" fill="#1d1020"/>`;
  g.forEach((row, y) => row.forEach((c, x) => {
    const inHole = hole && x >= hole.x && x < hole.x + hole.k && y >= hole.y && y < hole.y + hole.k;
    if (!inHole) out += `<rect x="${x * s + gap}" y="${y * s + gap}" width="${s - 2 * gap}" height="${s - 2 * gap}" rx="${rr}" fill="${COLORS[c]}"/>`;
  }));
  if (hole) out += `<rect x="${hole.x * s + 1}" y="${hole.y * s + 1}" width="${hole.k * s - 2}" height="${hole.k * s - 2}" fill="none" stroke="#fbf7ee" stroke-width="2" stroke-dasharray="4 3" rx="${rr}"/>`;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${out}</svg>`;
};

export default {
  id: 'patch', cat: 'perception', name: '빈 조각 찾기', who: 'cat',
  thumb: `<svg viewBox="0 0 100 100"><rect width="100" height="100" rx="14" fill="#1d1020"/>${[[0, 2, 2, 0], [1, 2, 2, 1], [3, 0, 0, 3], [1, 1, 1, 1]].map((row, y) => row.map((c, x) => (x === 2 && y === 2 ? '' : `<rect x="${x * 25 + 2}" y="${y * 25 + 2}" width="21" height="21" rx="5" fill="${['#ffd23f', '#3a6fe0', '#ec4a32', '#58c561'][c]}"/>`)).join('')).join('')}<rect x="52" y="52" width="21" height="21" rx="5" fill="none" stroke="#fbf7ee" stroke-width="3" stroke-dasharray="5 4"/></svg>`,
  desc: '그림의 빈 곳에 딱 맞는 조각 고르기',
  line: '빈 곳에 맞는 조각은<br>어느 것일까?', hint: '그림은 좌우가 똑같아요',
  round(r) {
    const m = make(r.level, r.rng);
    r.pad.className = 'pad grid2';
    for (const c of m.choices) r.pad.append(btn(svg(c, 56), () => (c === m.answer ? r.right() : r.wrong())));
    const size = Math.min(230, r.stage.clientHeight - 60);
    r.stage.append(h('div.q', {}, '빈 곳에 맞는 조각은?'), h('div.tilebox', { style: { padding: '8px' }, html: svg(m.pic, size, { x: m.hx, y: m.hy, k: m.k }) }));
  },
};
