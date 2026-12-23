// 숫자 · 숫자 풍선: balloons drift up the sky; pop them in number order, whatever their size or height.
import { h, onTap, tone } from '../ui.js';
import { int, pick, shuffle } from '../rand.js';

const O = '#2a1d48';
const COLORS = ['#ec4a32', '#ffd23f', '#3a6fe0', '#58c561', '#b44be8', '#ff9ec0'];
const DARK_TEXT = ['#ffd23f', '#ff9ec0'];
const COLS = 3;

// A balloon in a 100×140 box: round body (y 6–104), shade, shine, knot and a wavy string.
const body = (c) => `<path d="M50 104c-6 8 7 13 0 21s5 9 1 13" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>
  <path d="M50 6C24 6 8 26 8 50c0 28 22 48 42 54 20-6 42-26 42-54C92 26 76 6 50 6z" fill="${c}" stroke="${O}" stroke-width="4"/>
  <path d="M74 18c12 10 16 26 12 42-4 18-18 32-34 38 22-2 36-22 36-46 0-14-5-26-14-34z" fill="#000" opacity=".14"/>
  <ellipse cx="29" cy="34" rx="7" ry="14" fill="#fff" opacity=".6" transform="rotate(30 29 34)"/><circle cx="24" cy="54" r="3.5" fill="#fff" opacity=".5"/>
  <path d="M50 102l-7 9h14z" fill="${c}" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>`;
const art = (c) => `<svg viewBox="0 0 100 140" width="100%" height="100%">${body(c)}</svg>`;

// Thumbnail: three balloons on one bunch of strings.
const thumb = `<svg viewBox="0 0 100 100">
  <path d="M50 96L26 54M50 96L50 40M50 96L74 58" stroke="${O}" stroke-width="3" stroke-linecap="round"/>
  <g transform="translate(4 14) scale(.42)">${body('#3a6fe0')}</g><g transform="translate(54 18) scale(.42)">${body('#ffd23f')}</g>
  <g transform="translate(25 -1) scale(.5)">${body('#ec4a32')}</g></svg>`;

// Values are all different; at higher levels a balloon shows a small sum instead. On trick rounds the
// smaller the number the bigger the balloon. Balloons ride in three columns; two in a column sit half a
// lap apart (phase), and each column drifts up at its own pace.
export function make(level, rng) {
  const n = Math.min(6, 3 + Math.floor(level / 2));
  const up = level < 5 || rng() < 0.6;
  const values = new Set();
  while (values.size < n) values.add(int(rng, 1, level < 4 ? 20 : 40));
  const trick = level >= 3 && rng() < 0.5;
  const sizes = Array.from({ length: n }, () => int(rng, 54, 84)).sort((a, b) => b - a);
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
    return { v, label, size: trick ? sizes[rank.indexOf(v)] : int(rng, 54, 84), col, phase: (base[col] + Math.floor(k / COLS) / inCol) % 1, color: COLORS[k % COLORS.length] };
  });
  const speeds = Array.from({ length: COLS }, () => 0.8 + rng() * 0.4);
  return { up, trick, balloons, speeds, order: [...values].sort((a, b) => (up ? a - b : b - a)) };
}

export default {
  id: 'balloon', cat: 'number', name: '숫자 풍선', who: 'cat',
  thumb,
  desc: '풍선을 숫자 순서대로 터뜨리기',
  line: '숫자 순서대로<br>풍선을 터뜨려!', hint: '풍선 크기에 속지 마세요',
  round(r) {
    const m = make(r.level, r.rng);
    const sky = h('div.bl-sky');
    const slots = m.order.map(() => h('i.bl-slot'));
    const q = h('div.q', { html: m.up ? '<b>작은</b> 수부터 차례로!' : '<b>큰</b> 수부터 차례로!' });
    r.stage.append(q, sky);
    r.pad.append(h('div.bl-track', {}, slots));
    const W = sky.clientWidth, H = sky.clientHeight, cw = W / COLS, fit = Math.min(1, (cw - 14) / 84);
    const rise = 22 + r.level * 4; // px per second
    // The number rides from just above the ground up to just under the banner, then comes up out of the ground again.
    // One lap per column (sized by its biggest balloon) keeps two balloons in a column half a lap apart.
    const ceil = q.offsetTop + q.offsetHeight;
    const lanes = m.speeds.map((_, c) => {
      const w = Math.max(...m.balloons.filter((b) => b.col === c).map((b) => b.size * fit));
      return { top: ceil + 0.22 * w, lap: H - 0.2 * w - (ceil + 0.22 * w) }; // number centre: 0.55 w below the balloon's top
    });
    let i = 0;
    const live = m.balloons.map((b) => {
      const w = b.size * fit;
      const el = h('div.bl-b', { style: { width: `${w}px`, height: `${w * 1.4}px`, fontSize: `${Math.round(w * (b.label.length > 3 ? 0.24 : 0.34))}px` }, html: art(b.color) },
        h(`span${DARK_TEXT.includes(b.color) ? '.ink' : ''}`, {}, b.label));
      const o = { el, w, x: (b.col + 0.5) * cw - w / 2, y: 0, ...lanes[b.col], ph: r.rng() * 6, gone: false };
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
        burst(sky, o, b.color);
        el.classList.add('popped');
        slot.textContent = b.v;
        slot.style.setProperty('--b', b.color);
        slot.classList.add('on');
        tone(520 + i * 90, 90);
        if (i === m.order.length) r.right(); else r.hit(0.2);
      });
      return { ...b, o };
    });
    const place = (t) => {
      for (const b of live) {
        const { o } = b;
        if (o.gone) continue;
        const d = (b.phase * o.lap + (rise * m.speeds[b.col] * t) / 1000) % o.lap; // distance risen this lap
        o.y = o.top + o.lap - d - 0.55 * o.w;
        o.el.style.opacity = Math.min(1, (o.lap - d) / 16); // fades out in its last 16px under the banner
        o.el.style.transform = `translate(${o.x + Math.sin(t / 900 + o.ph) * 4}px, ${o.y}px) rotate(${Math.sin(t / 1100 + o.ph) * 4}deg)`;
      }
    };
    const t0 = performance.now();
    place(0);
    r.frame((dt, t) => place(t - t0));
  },
};

// Shards and a ring where a balloon popped.
function burst(sky, o, color) {
  const at = { left: `${o.x + o.w / 2}px`, top: `${o.y + o.w * 0.4}px` };
  const fx = h('div.bl-fx', { style: { ...at, '--b': color } }, h('i.ring'),
    Array.from({ length: 8 }, (_, k) => h('i.shard', { style: { '--a': `${k * 45 + 20}deg` } })));
  fx.addEventListener('animationend', (e) => e.target.classList.contains('ring') && fx.remove());
  sky.append(fx);
}
