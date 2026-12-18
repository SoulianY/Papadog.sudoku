// 숫자 · 숫자 풍선: pop the floating balloons in number order, whatever their size or height.
import { h, onTap } from '../ui.js';
import { int, pick, shuffle } from '../rand.js';

const COLORS = ['#ec4a32', '#ffd23f', '#3a6fe0', '#58c561', '#b44be8', '#ff9ec0'];

// A balloon shows a number or, at higher levels, a small sum; values are all different.
// A pixel balloon: body, shine, knot and a wiggly string, outlined.
const SHAPE = ['...####...', '.########.', '##########', '##########', '##########', '##########', '.########.', '..######..', '...####...', '....##....', '...####...'];
function art(color) {
  const at = (x, y) => SHAPE[y]?.[x] === '#';
  const px = (x, y, fill) => `<rect x="${x + 1}" y="${y + 1}" width="1.02" height="1.02" fill="${fill}"/>`;
  let out = '';
  for (let y = -1; y <= SHAPE.length; y++) for (let x = -1; x <= 10; x++) {
    if (at(x, y)) {
      out += px(x, y, color);
      if (x + y > 11 && y < 9) out += px(x, y, 'rgba(0,0,0,.22)'); // shade, lower right
      if ((x === 2 && y > 0 && y < 4) || (x === 3 && y === 1)) out += px(x, y, '#fff'); // shine
    } else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy))) out += px(x, y, '#1a1030');
  }
  out += '<path d="M6 13h1v1h-1zM5 14h1v1h-1zM6 15h1v1h-1zM5 16h1v1h-1z" fill="#c9cff0"/>';
  return `<svg viewBox="0 0 12 17" width="100%" height="100%" shape-rendering="crispEdges">${out}</svg>`;
}

export function make(level, rng) {
  const n = Math.min(6, 3 + Math.floor(level / 2));
  const up = level < 5 || rng() < 0.6;
  const values = new Set();
  while (values.size < n) values.add(int(rng, 1, level < 4 ? 20 : 40));
  const balloons = shuffle(rng, [...values]).map((v) => {
    let label = String(v);
    if (level >= 4 && rng() < 0.5) {
      if (level >= 7 && rng() < 0.4 && v % 2 === 0 && v > 4) { const a = pick(rng, [2, ...(v % 3 ? [] : [3]), ...(v % 4 ? [] : [4])]); label = `${a}×${v / a}`; }
      else if (rng() < 0.5 && v > 2) { const a = int(rng, 1, v - 1); label = `${a}+${v - a}`; }
      else { const a = int(rng, 1, 9); label = `${v + a}−${a}`; }
    }
    return { v, label, size: int(rng, 54, 84) };
  });
  return { up, balloons, order: [...values].sort((a, b) => (up ? a - b : b - a)) };
}

export default {
  id: 'balloon', cat: 'number', name: '숫자 풍선', who: 'cat',
  thumb: art('#ec4a32'),
  desc: '풍선을 숫자 순서대로 터뜨리기',
  line: '숫자 순서대로<br>풍선을 터뜨려!', hint: '풍선 크기에 속지 마세요',
  round(r) {
    const m = make(r.level, r.rng);
    const sky = h('div.sky');
    const track = h('div.track');
    r.stage.append(h('div.q', { html: m.up ? '<b>작은</b> 수부터 차례로!' : '<b>큰</b> 수부터 차례로!' }), sky);
    r.pad.append(track);
    const W = sky.clientWidth, H = sky.clientHeight;
    const cols = 3, rows = Math.ceil(m.balloons.length / cols), cw = W / cols, rh = H / rows;
    let i = 0;
    const live = m.balloons.map((b, k) => {
      const el = h('div.balloon', { style: { width: `${b.size}px`, height: `${(b.size * 17) / 12}px`, fontSize: `${b.label.length > 3 ? 15 : 20}px`, color: ['#ffd23f', '#ff9ec0'].includes(COLORS[k % COLORS.length]) ? '#2a1d48' : '#fff' }, html: art(COLORS[k % COLORS.length]) }, h('span', {}, b.label));
      const x = (k % cols + 0.5) * cw - b.size / 2 + int(r.rng, -12, 12), y = (Math.floor(k / cols) + 0.5) * rh - b.size * 0.6;
      sky.append(el);
      onTap(el, () => {
        if (!r.live || el.classList.contains('pop')) return;
        if (b.v !== m.order[i]) return r.wrong();
        i++;
        el.classList.add('pop');
        track.append(h('b.px', {}, String(b.v)));
        if (i === m.order.length) r.right(); else r.hit(0.2);
      });
      return { el, x, y, ph: r.rng() * 6 };
    });
    r.frame((dt, t) => { for (const b of live) b.el.style.transform = `translate(${b.x + Math.sin(t / 900 + b.ph) * 8}px, ${b.y + Math.sin(t / 700 + b.ph) * 10}px)`; });
  },
};
