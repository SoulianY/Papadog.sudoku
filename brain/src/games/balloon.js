// 숫자 · 숫자 풍선: pop the floating balloons in number order, whatever their size or height.
import { h, onTap } from '../ui.js';
import { int, pick, shuffle } from '../rand.js';

const COLORS = ['#ec4a32', '#ffd23f', '#3a6fe0', '#58c561', '#b44be8', '#ff9ec0'];

// A balloon shows a number or, at higher levels, a small sum; values are all different.
// A balloon: body, shade, shine, knot and a curly string, outlined.
function art(color) {
  return `<svg viewBox="0 0 60 86" width="100%" height="100%"><g stroke="#1a1030" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M30 70c-4 6 6 8 1 13" fill="none" stroke="#c9cff0" stroke-width="2.5"/>
    <path d="M30 66l-5 7h10z" fill="${color}"/>
    <path d="M30 4C15 4 5 16 5 31c0 18 13 31 25 37 12-6 25-19 25-37C55 16 45 4 30 4z" fill="${color}"/></g>
    <path d="M47 22c5 14 0 30-15 41 13-4 20-16 20-29 0-4-2-9-5-12z" fill="#000" opacity=".18"/>
    <ellipse cx="18" cy="22" rx="5" ry="9" fill="#fff" opacity=".7" transform="rotate(25 18 22)"/></svg>`;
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
        track.append(h('b', {}, String(b.v)));
        if (i === m.order.length) r.right(); else r.hit(0.2);
      });
      return { el, x, y, ph: r.rng() * 6 };
    });
    r.frame((dt, t) => { for (const b of live) b.el.style.transform = `translate(${b.x + Math.sin(t / 900 + b.ph) * 8}px, ${b.y + Math.sin(t / 700 + b.ph) * 10}px)`; });
  },
};
