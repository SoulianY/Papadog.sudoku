// 직감 · 흐림 탐정: a picture starts as a coarse mosaic (or zoomed right in) and sharpens; name it as early as you can.
import { h, btn } from '../ui.js';
import { sprite, img, SPRITES, THINGS, ANIMALS } from '../art.js';
import { pick, sample, shuffle, int } from '../rand.js';

// One value per step: mosaic cells across, or zoom factor. The last step shows the picture plainly.
export const STEPS = { mosaic: [5, 8, 12, 18, 28, 0], zoom: [5, 3.6, 2.6, 1.9, 1.35, 1] };

export function make(level, rng) {
  const pool = rng() < 0.5 ? ANIMALS : THINGS;
  const answer = pick(rng, pool);
  const others = level >= 5 ? pool : [...ANIMALS, ...THINGS];
  const choices = shuffle(rng, [answer, ...sample(rng, others.filter((id) => id !== answer), 3)]);
  return { answer, choices, mode: rng() < 0.5 ? 'mosaic' : 'zoom', step: Math.max(650, 1300 - 60 * level), cx: int(rng, 25, 75), cy: int(rng, 25, 75) };
}

export default {
  id: 'blur', cat: 'intuition', name: '흐림 탐정', who: 'cat',
  thumb: sprite('rabbit'),
  desc: '점점 또렷해지는 그림이 무엇인지 맞히기',
  line: '점점 또렷해지는 그림!<br>뭔지 알면 바로 골라', hint: '빨리 맞힐수록 점수가 커요',
  round(r) {
    const m = make(r.level, r.rng);
    const steps = STEPS[m.mode];
    // The mosaic: the picture drawn into a few cells, shown large with hard pixel edges.
    const pic = m.mode === 'mosaic' ? h('canvas.blur-pic.mosaic') : h('div.blur-pic', { html: sprite(m.answer, 200) });
    pic.style.transformOrigin = `${m.cx}% ${m.cy}%`;
    const source = new Image();
    let cells = steps[0];
    source.onload = () => m.mode === 'mosaic' && r.live && draw(cells);
    source.src = img(m.answer);
    const bar = h('i');
    r.stage.append(h('div.q', {}, '어떤 그림일까? 맞혀 봐!'), h('div.blur-box', {}, pic), h('div.clarity', {}, h('span', {}, '선명도'), h('b', {}, bar)));
    let i = 0;
    const draw = (n) => {
      const size = n || 200, k = Math.min(size / source.naturalWidth, size / source.naturalHeight);
      pic.width = pic.height = size;
      const c = pic.getContext('2d');
      c.fillStyle = '#fdf8ec';
      c.fillRect(0, 0, size, size);
      c.drawImage(source, (size - source.naturalWidth * k) / 2, (size - source.naturalHeight * k) / 2, source.naturalWidth * k, source.naturalHeight * k);
    };
    const show = () => {
      const v = steps[i];
      if (m.mode === 'zoom') pic.style.transform = `scale(${v})`;
      else { cells = v; if (source.naturalWidth) draw(v); }
      bar.style.width = `${Math.round((100 * (i + 1)) / steps.length)}%`;
      if (i < steps.length - 1) { i++; r.after(m.step, show); }
    };
    show();
    r.pad.classList.add('grid2');
    for (const id of m.choices) r.pad.append(btn(`${sprite(id, 40)}<span>${SPRITES[id].name}</span>`, () => {
      if (id !== m.answer) return r.wrong();
      r.hit(Math.max(0, (steps.length - 1 - i) * 0.25)); // early bonus
      r.right();
    }, 'pick'));
  },
};
