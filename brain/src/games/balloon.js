// 숫자 · 숫자 풍선: balloons drift up the sky; pop them in number order, whatever their size or height.
import { h, onTap } from '../ui.js';
import { int, pick, shuffle } from '../rand.js';

const COLORS = ['red', 'yellow', 'blue', 'green', 'purple', 'pink'];
const COLS = 3, MIN = 60, MAX = 86;
// A balloon cut out of the mockup (117×150), its string drawn by CSS.
const art = (color) => `<img src="img/s/balloon-${color}.png" alt="" draggable="false">`;

// Values are all different; at higher levels a balloon shows a small sum instead. On trick rounds the
// smaller the number the bigger the balloon. Balloons ride in three columns; two in a column sit half a
// lap apart (phase), and each column drifts up at its own pace.
export function make(level, rng) {
  const n = Math.min(6, 3 + Math.floor(level / 2));
  const up = level < 5 || rng() < 0.6;
  const values = new Set();
  while (values.size < n) values.add(int(rng, 1, level < 4 ? 20 : 40));
  const trick = level >= 3 && rng() < 0.5;
  const sizes = Array.from({ length: n }, () => int(rng, MIN, MAX)).sort((a, b) => b - a);
  const rank = [...values].sort((a, b) => a - b);
  const base = shuffle(rng, [0.15, 0.4, 0.62]).map((p) => p + rng() * 0.1); // staggered, all in sight at the start
  const balloons = shuffle(rng, [...values]).map((v, k) => {
    let label = String(v);
    if (level >= 4 && rng() < 0.5) {
      if (level >= 7 && rng() < 0.4 && v % 2 === 0 && v > 4) { const a = pick(rng, [2, ...(v % 3 ? [] : [3]), ...(v % 4 ? [] : [4])]); label = `${a}×${v / a}`; }
      else if (rng() < 0.5 && v > 2) { const a = int(rng, 1, v - 1); label = `${a}+${v - a}`; }
      else { const a = int(rng, 1, 9); label = `${v + a}−${a}`; }
    }
    const col = k % COLS, inCol = Math.ceil((n - col) / COLS);
    return { v, label, size: trick ? sizes[rank.indexOf(v)] : int(rng, MIN, MAX), col, phase: (base[col] + Math.floor(k / COLS) / inCol) % 1, color: COLORS[k % COLORS.length] };
  });
  const speeds = Array.from({ length: COLS }, () => 0.8 + rng() * 0.4);
  return { up, trick, balloons, speeds, order: [...values].sort((a, b) => (up ? a - b : b - a)) };
}

export default {
  id: 'balloon', cat: 'number', name: '숫자 풍선', who: 'cat',
  thumb: art('red'),
  desc: '풍선을 숫자 순서대로 터뜨리기',
  line: '숫자 순서대로<br>풍선을 터뜨려!', hint: '풍선 크기에 속지 마세요',
  round(r) {
    const m = make(r.level, r.rng);
    const sky = h('div.sky');
    const slots = m.order.map(() => h('i.balloon-slot'));
    const q = h('div.q', { html: m.up ? '<b>작은</b> 수부터 차례로!' : '<b>큰</b> 수부터 차례로!' });
    r.stage.append(q, sky);
    r.pad.append(h('div.track', {}, h('p.balloon-tip', {}, '터뜨린 순서가 여기에 나와요'), h('div.balloon-slots', {}, slots)));
    const W = sky.clientWidth, H = sky.clientHeight, cw = W / COLS, fit = Math.min(1, (cw - 14) / MAX);
    const rise = 22 + r.level * 4; // px per second
    // The number rides from just above the ground up to just under the banner, then comes up out of the ground again.
    // One lap per column (sized by its biggest balloon) keeps two balloons in a column half a lap apart.
    const ceil = q.offsetTop + q.offsetHeight - sky.offsetTop; // banner's bottom edge in sky coordinates
    const NUM = 0.57; // the number's centre sits 0.57 w below the balloon's top
    const lanes = m.speeds.map((_, c) => {
      const w = Math.max(...m.balloons.filter((b) => b.col === c).map((b) => b.size * fit));
      return { top: ceil + 0.22 * w, lap: H - 0.2 * w - (ceil + 0.22 * w) };
    });
    let i = 0;
    const live = m.balloons.map((b) => {
      const w = b.size * fit;
      const el = h('div.balloon', { style: { width: `${w}px`, height: `${(w * 150) / 117}px`, fontSize: `${b.label.length > 3 ? w * 0.24 : w * 0.36}px` }, html: art(b.color) }, h('span', {}, b.label));
      const o = { el, w, x: (b.col + 0.5) * cw - w / 2, ...lanes[b.col], ph: r.rng() * 6, gone: false };
      el.addEventListener('animationend', () => el.classList.remove('bad'));
      sky.append(el);
      onTap(el, () => {
        if (!r.live || o.gone) return;
        const slot = slots[i];
        if (b.v !== m.order[i]) {
          el.classList.add('bad');
          slot.textContent = b.label;
          slot.classList.add('bad');
          return r.wrong();
        }
        i++;
        o.gone = true;
        el.classList.add('pop');
        slot.textContent = b.v;
        slot.classList.add('on');
        if (i === m.order.length) r.right(); else r.hit(0.2);
      });
      return { ...b, o };
    });
    const place = (t) => {
      for (const b of live) {
        const { o } = b;
        if (o.gone) continue;
        const d = (b.phase * o.lap + (rise * m.speeds[b.col] * t) / 1000) % o.lap; // distance risen this lap
        o.el.style.opacity = Math.min(1, (o.lap - d) / 16); // fades out in its last 16px under the banner
        o.el.style.transform = `translate(${o.x + Math.sin(t / 900 + o.ph) * 4}px, ${o.top + o.lap - d - NUM * o.w}px) rotate(${Math.sin(t / 1100 + o.ph) * 4}deg)`;
      }
    };
    const t0 = performance.now();
    place(0);
    r.frame((dt, t) => place(t - t0));
  },
};
