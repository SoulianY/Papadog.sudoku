// 지각 · 기찻길 잇기: fill the gaps in the track with the right pieces so the train gets from 출발 to 도착.
import { h, onTap, btn } from '../ui.js';
import { int, shuffle, pick } from '../rand.js';

const STEP = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const OPP = { n: 's', s: 'n', e: 'w', w: 'e' };
export const PIECES = ['ns', 'ew', 'ne', 'nw', 'es', 'sw'];
const key = (a, b) => 'nesw'.split('').filter((d) => d === a || d === b).join('');

// A path that only moves down, left or right, from the top row to the bottom row. Each path cell
// is a piece joining the side it comes in from and the side it leaves by.
export function make(level, rng) {
  const cols = level < 5 ? 4 : 5, rows = level < 4 ? 5 : 6;
  let x = int(rng, 0, cols - 1), from = 'n';
  const start = x, path = [];
  for (let y = 0; y < rows; y++) {
    const tx = int(rng, 0, cols - 1);
    while (x !== tx) {
      const d = tx > x ? 'e' : 'w';
      path.push({ x, y, piece: key(from, d) });
      from = OPP[d];
      x += STEP[d][0];
    }
    path.push({ x, y, piece: key(from, 's') });
    from = 'n';
  }
  // Gaps never touch each other, so each gap has exactly one piece that fits.
  const want = Math.min(4, 1 + Math.floor(level / 3)), gaps = [];
  for (const c of shuffle(rng, path)) {
    if (gaps.length < want && !gaps.some((g) => Math.abs(g.x - c.x) + Math.abs(g.y - c.y) === 1)) gaps.push(c);
  }
  const tray = shuffle(rng, [...gaps.map((g) => g.piece), ...Array.from({ length: level < 3 ? 1 : 2 }, () => pick(rng, PIECES))]);
  return { cols, rows, start, goal: x, path, gaps, tray };
}

// Every piece is the straight (ns) or the curve (es) turned: [base, quarter turns clockwise].
const TURN = { ns: ['ns', 0], ew: ['ns', 1], es: ['es', 0], sw: ['es', 1], nw: ['es', 2], ne: ['es', 3] };
const TRACK = {
  ns: ['M20 0V40', 'M13 0V40M27 0V40'],
  es: ['M40 20A20 20 0 0 0 20 40', 'M40 27A13 13 0 0 0 27 40M40 13A27 27 0 0 0 13 40'],
};
// A piece of track on the grass: sleepers and two steel rails.
export function tile(piece) {
  const [base, turn] = TURN[piece], [mid, rails] = TRACK[base];
  return `<svg viewBox="0 0 40 40" width="100%" height="100%"><g transform="rotate(${turn * 90} 20 20)" fill="none">
    <path d="${mid}" stroke="#6e4528" stroke-width="22" stroke-dasharray="4 5"/><path d="${rails}" stroke="#3a3f52" stroke-width="4.4"/><path d="${rails}" stroke="#d9dee8" stroke-width="2.4"/></g></svg>`;
}
// A tray piece: the mockup's wooden tile, turned.
const card = (piece) => `<img src="img/s/rail-${TURN[piece][0]}.png" alt="" draggable="false" style="transform: rotate(${TURN[piece][1] * 90}deg)">`;

export default {
  id: 'rail', cat: 'perception', name: '기찻길 잇기', who: 'raccoon',
  thumb: '<img src="img/s/rail-es.png" alt="">',
  desc: '빈 칸에 맞는 선로를 놓아 기찻길 잇기',
  line: '아래에서 선로를 고르고<br>빈 칸을 톡!', hint: '선로 끝이 이웃 칸과 이어져야 해요',
  round(r) {
    const m = make(r.level, r.rng);
    let held = null, left = m.gaps.length;
    const tray = m.tray.map((p) => {
      const b = btn(card(p), () => { tray.forEach((t) => t.classList.remove('sel')); b.classList.add('sel'); held = b; }, 'rp');
      b.dataset.piece = p;
      return b;
    });
    r.pad.append(...tray);
    const q = h('div.q', {}, '선로를 골라 빈 칸에 톡!');
    r.stage.append(q);
    const W = r.stage.clientWidth, H = r.stage.clientHeight - q.offsetHeight - 12;
    const cs = Math.floor(Math.min(W / m.cols, H / (m.rows + 2), 58));
    const map = h('div.rails', { style: { gridTemplateColumns: `repeat(${m.cols}, ${cs}px)`, gridAutoRows: `${cs}px` } });
    const at = (x, y) => m.path.find((c) => c.x === x && c.y === y);
    // The train waits above the start; the goal flags stand below the end.
    const sign = (col, pic) => Array.from({ length: m.cols }, (_, x) => h('div.sign', { html: x === col ? `<img src="img/s/${pic}.png" alt="${pic === 'train' ? '출발' : '도착'}">` : '' }));
    map.append(...sign(m.start, 'train'));
    const cells = new Map();
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
      const c = at(x, y), gap = m.gaps.includes(c);
      const el = h(`div.rail${gap ? '.gap' : c ? '' : '.grass'}`, { html: c && !gap ? tile(c.piece) : '' });
      if (c) cells.set(c, el);
      if (gap) onTap(el, () => place(c, el));
      map.append(el);
    }
    map.append(...sign(m.goal, 'goal'));
    r.stage.append(map);
    function place(c, el) {
      if (!r.live || !held || !el.classList.contains('gap')) return;
      if (held.dataset.piece !== c.piece) return r.wrong();
      el.classList.remove('gap');
      el.innerHTML = tile(c.piece);
      held.disabled = true;
      held.classList.remove('sel');
      held = null;
      if (--left) return r.hit(0.2);
      // The train runs along the finished track, then the round is won.
      m.path.forEach((p, i) => r.after(i * 45, () => cells.get(p).classList.add('lit')));
      r.after(m.path.length * 45 + 150, () => r.right());
    }
  },
};
