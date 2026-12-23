// 직감 · 흐림 탐정: a picture is hidden three ways — blurred, zoomed right in, or behind tiles that open
// one by one — and slowly comes clear. Name it as early as you can; near the end a hint shows its first consonant.
import { h, btn } from '../ui.js';
import { sprite, SPRITES, THINGS, ANIMALS } from '../art.js';
import { pick, sample, shuffle, int } from '../rand.js';

// One value per step: blur radius in px, zoom factor, or tiles still covering the picture (of TILES).
// The last step shows the picture plainly.
export const STEPS = { blur: [28, 20, 13, 8, 4, 0], zoom: [7, 4.6, 3, 2, 1.4, 1], peek: [16, 13, 10, 7, 3, 0] };
export const MODES = Object.keys(STEPS);
export const TILES = 16; // 4 × 4
export const HINT_AT = 4; // step at which the first consonant appears (one bonus pip left)

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
// '토끼' → 'ㅌ' (other choices may share it: a nudge, not the answer)
export const initial = (word) => {
  const c = word.charCodeAt(0) - 0xac00;
  return c >= 0 && c <= 11171 ? CHO[Math.floor(c / 588)] : word[0];
};

export function make(level, rng) {
  const pool = rng() < 0.5 ? ANIMALS : THINGS;
  const answer = pick(rng, pool);
  const others = level >= 5 ? pool : [...ANIMALS, ...THINGS];
  const choices = shuffle(rng, [answer, ...sample(rng, others.filter((id) => id !== answer), 3)]);
  const order = shuffle(rng, Array.from({ length: TILES }, (_, i) => i)); // tile opening order (peek)
  return { answer, choices, mode: pick(rng, MODES), order, step: Math.max(650, 1300 - 60 * level), cx: int(rng, 25, 75), cy: int(rng, 25, 75) };
}

const O = '#2a1d48';
// Thumbnail: a photo half hidden behind tiles, a magnifying glass over it.
const THUMB = `<svg viewBox="0 0 100 100">
  <rect x="4" y="4" width="80" height="80" rx="14" fill="#fff" stroke="${O}" stroke-width="4"/>
  <rect x="10" y="10" width="68" height="68" rx="8" fill="#ffe7c2"/>
  ${sprite('rabbit', 66).replace('<svg ', '<svg x="8" y="12" ')}
  ${[[2, 0], [2, 1], [0, 2]].map(([c, r]) => `<rect x="${11 + c * 23}" y="${11 + r * 23}" width="20" height="20" rx="6" fill="#b44be8" stroke="${O}" stroke-width="3.5"/>`).join('')}
  <path d="M79 79l11 11" stroke="${O}" stroke-width="12" stroke-linecap="round"/><path d="M80 80l9 9" stroke="#f4c542" stroke-width="5.5" stroke-linecap="round"/>
  <circle cx="68" cy="68" r="16" fill="#d9f3ff" fill-opacity=".3" stroke="${O}" stroke-width="5"/>
  <path d="M59 63a10 10 0 0 1 8-8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
</svg>`;

export default {
  id: 'blur', cat: 'intuition', name: '흐림 탐정', who: 'cat',
  thumb: THUMB,
  desc: '흐리거나 가려진 그림이 무엇인지 맞히기',
  line: '서서히 드러나는 그림!<br>뭔지 알면 바로 골라', hint: '빨리 맞힐수록 점수가 커요',
  round(r) {
    const m = make(r.level, r.rng);
    const steps = STEPS[m.mode], last = steps.length - 1;
    const pic = h('div.blur-pic', { html: sprite(m.answer, 200) });
    pic.style.transformOrigin = `${m.cx}% ${m.cy}%`;
    const tiles = m.order.map(() => h('i'));
    const cover = h('div.blur-cover', {}, tiles);
    const box = h(`div.blur-box.${m.mode}`, {}, pic, m.mode === 'peek' ? cover : null);
    const frame = h('div.blur-frame', {}, box);
    const pips = Array.from({ length: last }, () => h('i'));
    const hint = h('div.blur-hint', {}, '힌트 ', h('b', {}, '?'));
    r.stage.append(h('div.q', {}, '이건 뭘까?'), frame, h('div.blur-meta', {}, h('div.blur-pips', {}, h('span', {}, '★'), pips), hint));

    let i = 0;
    const show = () => {
      const v = steps[i];
      if (m.mode === 'blur') pic.style.filter = v ? `blur(${v}px) brightness(${1 - v / 80})` : 'none';
      else if (m.mode === 'zoom') pic.style.transform = `scale(${v})`;
      else m.order.slice(0, TILES - v).forEach((t) => tiles[t].classList.add('off'));
      pips.forEach((p, k) => p.classList.toggle('off', k >= last - i));
      if (i === HINT_AT) { hint.lastChild.textContent = initial(SPRITES[m.answer].name); hint.classList.add('on'); }
    };
    // The first look appears at once; after that each step eases in over the whole step.
    pic.style.transition = 'none';
    show();
    r.after(30, () => { pic.style.transition = `filter ${m.step}ms linear, transform ${m.step}ms ease-in-out`; });
    const next = () => { if (i < last) { i++; show(); r.after(m.step, next); } };
    r.after(m.step, next);

    // Either way the picture comes clear at once, so a miss still shows what it was.
    const reveal = () => {
      pic.style.transition = 'filter .25s ease-out, transform .3s cubic-bezier(.2, .8, .3, 1.2)';
      pic.style.filter = 'none';
      pic.style.transform = 'none';
      tiles.forEach((t) => t.classList.add('off'));
    };
    r.pad.classList.add('grid2');
    const buttons = m.choices.map((id) => btn(SPRITES[id].name, (b) => {
      if (!r.live) return;
      reveal();
      if (id !== m.answer) {
        b.classList.add('no');
        buttons[m.choices.indexOf(m.answer)].classList.add('yes');
        return r.wrong();
      }
      b.classList.add('yes');
      frame.classList.add('win');
      frame.append(h('div.blur-burst', {}, Array.from({ length: 10 }, (_, k) => h('i', { style: { '--a': `${k * 36}deg` } }))));
      r.hit(1 + (last - i) * 0.25); // early bonus; one hit so score, combo and the +n pop agree
      r.next(); // no shared ○ mark: the green card and the stars are the feedback
    }));
    r.pad.append(...buttons);
  },
};
