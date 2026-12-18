// 직감 · 흐림 탐정: a picture starts blurred (or zoomed right in) and sharpens; name it as early as you can.
import { h, btn } from '../ui.js';
import { sprite, SPRITES, THINGS, ANIMALS } from '../art.js';
import { pick, sample, shuffle, int } from '../rand.js';

// One value per step: blur radius in px, or zoom factor. The last step shows the picture plainly.
export const STEPS = { blur: [18, 12, 8, 5, 2.5, 0], zoom: [5, 3.6, 2.6, 1.9, 1.35, 1] };

export function make(level, rng) {
  const pool = rng() < 0.5 ? ANIMALS : THINGS;
  const answer = pick(rng, pool);
  const others = level >= 5 ? pool : [...ANIMALS, ...THINGS];
  const choices = shuffle(rng, [answer, ...sample(rng, others.filter((id) => id !== answer), 3)]);
  return { answer, choices, mode: rng() < 0.5 ? 'blur' : 'zoom', step: Math.max(650, 1300 - 60 * level), cx: int(rng, 25, 75), cy: int(rng, 25, 75) };
}

export default {
  id: 'blur', cat: 'intuition', name: '흐림 탐정', who: 'cat',
  thumb: sprite('rabbit'),
  desc: '점점 또렷해지는 그림이 무엇인지 맞히기',
  line: '점점 또렷해지는 그림!<br>뭔지 알면 바로 골라', hint: '빨리 맞힐수록 점수가 커요',
  round(r) {
    const m = make(r.level, r.rng);
    const pic = h('div.blur-pic', { html: sprite(m.answer, 200) });
    pic.style.transformOrigin = `${m.cx}% ${m.cy}%`;
    r.stage.append(h('div.q', {}, '이건 뭘까?'), h('div.blur-box', {}, pic));
    let i = 0;
    const show = () => {
      const v = STEPS[m.mode][i];
      if (m.mode === 'blur') pic.style.filter = v ? `blur(${v}px)` : 'none';
      else pic.style.transform = `scale(${v})`;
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
