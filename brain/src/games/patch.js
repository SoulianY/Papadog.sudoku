// 지각 · 빈 조각 찾기: a mirror-pattern picture has a hole; pick the piece that fills it.
import { h, btn } from '../ui.js';
import { int, shuffle } from '../rand.js';

export const COLORS = ['#ec4a32', '#ffd23f', '#3a6fe0', '#58c561', '#fbf7ee', '#2a2140'];

// The picture is left-right symmetric, so the hole (kept on one side) can be read off the other side.
export function make(level, rng) {
  const n = level < 4 ? 6 : 8, k = level < 7 ? 2 : 3, colors = level < 3 ? 3 : level < 6 ? 4 : 5;
  const pic = Array.from({ length: n }, () => Array(n).fill(0));
  for (let y = 0; y < n; y++) for (let x = 0; x < n / 2; x++) pic[y][x] = pic[y][n - 1 - x] = int(rng, 0, colors - 1);
  const hx = rng() < 0.5 ? int(rng, 0, n / 2 - k) : int(rng, n / 2, n - k), hy = int(rng, 0, n - k);
  const cut = (x0, y0, p = pic) => Array.from({ length: k }, (_, y) => p[y0 + y].slice(x0, x0 + k));
  const answer = cut(hx, hy);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const choices = [answer];
  const add = (c) => { if (!choices.some((d) => same(c, d))) choices.push(c); };
  add(answer.map((row) => [...row].reverse())); // mirrored: the classic trap
  for (let t = 0; choices.length < 4 && t < 50; t++) {
    if (t % 2) add(cut(int(rng, 0, n - k), int(rng, 0, n - k)));
    else {
      const c = answer.map((row) => [...row]);
      const y = int(rng, 0, k - 1), x = int(rng, 0, k - 1);
      c[y][x] = (c[y][x] + int(rng, 1, colors - 1)) % colors;
      add(c);
    }
  }
  return { n, k, pic, hx, hy, answer, choices: shuffle(rng, choices) };
}

const svg = (g, size, hole) => {
  const n = g.length, s = size / n;
  let out = '';
  g.forEach((row, y) => row.forEach((c, x) => {
    const inHole = hole && x >= hole.x && x < hole.x + hole.k && y >= hole.y && y < hole.y + hole.k;
    out += `<rect x="${x * s}" y="${y * s}" width="${s + 0.5}" height="${s + 0.5}" fill="${inHole ? '#1d1020' : COLORS[c]}"/>`;
  }));
  if (hole) out += `<rect x="${hole.x * s + 1}" y="${hole.y * s + 1}" width="${hole.k * s - 2}" height="${hole.k * s - 2}" fill="none" stroke="#fbf7ee" stroke-width="2" stroke-dasharray="4 3"/>`;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" shape-rendering="crispEdges">${out}</svg>`;
};

export default {
  id: 'patch', cat: 'perception', name: '빈 조각 찾기', who: 'cat',
  thumb: '<svg viewBox="0 0 4 4" shape-rendering="crispEdges"><path d="M0 0h4v4h-4z" fill="#3a6fe0"/><path d="M0 0h1v1h-1zM3 0h1v1h-1zM1 1h2v1h-2zM0 3h4v1h-4z" fill="#ffd23f"/><path d="M2 2h1v1h-1z" fill="#1d1020"/></svg>',
  desc: '그림의 빈 곳에 딱 맞는 조각 고르기',
  line: '빈 곳에 맞는 조각은<br>어느 것일까?', hint: '그림은 좌우가 똑같아요',
  round(r) {
    const m = make(r.level, r.rng);
    r.pad.className = 'pad grid2';
    for (const c of m.choices) r.pad.append(btn(svg(c, 56), () => (c === m.answer ? r.right() : r.wrong())));
    const size = Math.min(230, r.stage.clientHeight - 60);
    r.stage.append(h('div.q', {}, '빈 곳에 맞는 조각은?'), h('div.tilebox.px', { style: { padding: '8px' }, html: svg(m.pic, size, { x: m.hx, y: m.hy, k: m.k }) }));
  },
};
