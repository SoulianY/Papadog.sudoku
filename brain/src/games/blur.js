// 직감 · 흐림 탐정: a picture starts as big blocks (or zoomed right in) and sharpens; name it as early as you can.
import { h, btn } from '../ui.js';
import { grid, sprite, SPRITES, THINGS, ANIMALS } from '../art.js';
import { pick, sample, shuffle } from '../rand.js';

export const STEPS = { mosaic: [7, 5, 4, 3, 2, 1], zoom: [3, 4, 6, 8, 11, 14] };

export function make(level, rng) {
  const pool = rng() < 0.5 ? ANIMALS : THINGS;
  const answer = pick(rng, pool);
  const others = level >= 5 ? pool : [...ANIMALS, ...THINGS];
  const choices = shuffle(rng, [answer, ...sample(rng, others.filter((id) => id !== answer), 3)]);
  return { answer, choices, mode: rng() < 0.5 ? 'mosaic' : 'zoom', step: Math.max(650, 1300 - 60 * level), cx: 3 + Math.floor(rng() * 8), cy: 3 + Math.floor(rng() * 8) };
}

function paint(ctx, g, mode, s, cx, cy) {
  const bg = '#1c2446';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 14, 14);
  if (mode === 'mosaic') {
    for (let by = 0; by < 14; by += s) for (let bx = 0; bx < 14; bx += s) {
      const cells = [];
      for (let y = by; y < Math.min(14, by + s); y++) for (let x = bx; x < Math.min(14, bx + s); x++) cells.push(g[y][x]);
      const filled = cells.filter(Boolean);
      if (filled.length * 2 < cells.length) continue;
      const rgb = [0, 0, 0];
      for (const c of filled) for (let i = 0; i < 3; i++) rgb[i] += parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16) / filled.length;
      ctx.fillStyle = `rgb(${rgb.map(Math.round).join()})`;
      ctx.fillRect(bx, by, s, s);
    }
  } else {
    const x0 = Math.max(0, Math.min(14 - s, cx - s / 2)), y0 = Math.max(0, Math.min(14 - s, cy - s / 2));
    const k = 14 / s;
    for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) {
      const c = g[y][x];
      if (!c || x < x0 || x >= x0 + s || y < y0 || y >= y0 + s) continue;
      ctx.fillStyle = c;
      ctx.fillRect((x - x0) * k, (y - y0) * k, k + 0.05, k + 0.05);
    }
  }
}

export default {
  id: 'blur', cat: 'intuition', name: '흐림 탐정', who: 'cat',
  thumb: sprite('rabbit'),
  desc: '점점 또렷해지는 그림이 무엇인지 맞히기',
  line: '점점 또렷해지는 그림!<br>뭔지 알면 바로 골라', hint: '빨리 맞힐수록 점수가 커요',
  round(r) {
    const m = make(r.level, r.rng);
    const cv = h('canvas.blur-cv', { width: 14 * 16, height: 14 * 16 });
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.scale(16, 16);
    r.stage.append(h('div.q', {}, '이건 뭘까?'), cv);
    const g = grid(m.answer);
    let i = 0;
    const show = () => {
      paint(ctx, g, m.mode, STEPS[m.mode][i], m.cx, m.cy);
      if (i < STEPS[m.mode].length - 1) { i++; r.after(m.step, show); }
    };
    show();
    r.pad.classList.add('grid2');
    for (const id of m.choices) r.pad.append(btn(SPRITES[id].name, () => {
      if (id !== m.answer) return r.wrong();
      r.hit(Math.max(0, (STEPS[m.mode].length - 1 - i) * 0.25)); // early bonus
      r.right();
    }));
  },
};
