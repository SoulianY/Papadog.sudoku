// 직감 · 흐림 탐정: a picture is hidden three ways — a coarse mosaic, zoomed right in, or behind tiles that open
// one by one — and slowly comes clear. Name it as early as you can; near the end a hint shows its first consonant.
import { h, btn } from '../ui.js';
import { sprite, img, SPRITES, THINGS, ANIMALS } from '../art.js';
import { pick, sample, shuffle, int } from '../rand.js';

// One value per step: mosaic cells across, zoom factor, or tiles still covering the picture (of TILES).
// The first step never gives the answer away; the last step shows the picture plainly.
export const STEPS = { mosaic: [4, 6, 9, 14, 24, 0], zoom: [7, 4.6, 3, 2, 1.4, 1], peek: [16, 13, 10, 7, 3, 0] };
export const MODES = Object.keys(STEPS);
export const TILES = 16; // 4 × 4, no gaps
export const HINT_AT = 4; // step at which the first consonant appears (one bonus step left)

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

export default {
  id: 'blur', cat: 'intuition', name: '흐림 탐정', who: 'cat',
  thumb: sprite('rabbit'),
  desc: '점점 또렷해지는 그림이 무엇인지 맞히기',
  line: '점점 또렷해지는 그림!<br>뭔지 알면 바로 골라', hint: '빨리 맞힐수록 점수가 커요',
  round(r) {
    const m = make(r.level, r.rng);
    const steps = STEPS[m.mode], last = steps.length - 1;
    // The mosaic: the picture drawn into a few cells, shown large with hard pixel edges.
    const pic = m.mode === 'mosaic' ? h('canvas.blur-pic.mosaic') : h('div.blur-pic', { html: sprite(m.answer, 200) });
    pic.style.transformOrigin = `${m.cx}% ${m.cy}%`;
    const tiles = m.order.map(() => h('i'));
    const cover = m.mode === 'peek' ? h('div.blur-cover', {}, tiles) : null;
    const source = new Image();
    let cells = steps[0];
    source.onload = () => m.mode === 'mosaic' && r.live && draw(cells);
    source.src = img(m.answer);
    const bar = h('i');
    const hint = h('em.blur-hint', {}, '힌트 ', h('span', {}, '?'));
    r.stage.append(h('div.q', {}, '어떤 그림일까? 맞혀 봐!'), h('div.blur-box', {}, pic, cover),
      h('div.clarity', {}, h('span', {}, '선명도'), h('b', {}, bar), hint));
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
      else if (m.mode === 'peek') m.order.slice(0, TILES - v).forEach((t) => tiles[t].classList.add('off'));
      else { cells = v; if (source.naturalWidth) draw(v); }
      bar.style.width = `${Math.round((100 * (i + 1)) / steps.length)}%`;
      if (i === HINT_AT) { hint.lastChild.textContent = initial(SPRITES[m.answer].name); hint.classList.add('on'); }
    };
    // The first look appears at once (no zoom-in from the plain picture).
    pic.style.transition = 'none';
    show();
    r.after(30, () => { pic.style.transition = ''; });
    const next = () => { if (i < last) { i++; show(); r.after(m.step, next); } };
    r.after(m.step, next);

    // Either way the picture comes clear, so a miss still shows what it was.
    const reveal = () => {
      i = last;
      if (m.mode === 'zoom') pic.style.transform = 'none';
      else if (m.mode === 'peek') tiles.forEach((t) => t.classList.add('off'));
      else { cells = 0; if (source.naturalWidth) draw(0); }
    };
    r.pad.classList.add('grid2');
    const buttons = m.choices.map((id) => btn(`${sprite(id, 40)}<span>${SPRITES[id].name}</span>`, (b) => {
      if (!r.live) return;
      const at = i; // the step the player answered on
      reveal();
      r.pad.classList.add('blur-done');
      if (id !== m.answer) {
        b.classList.add('blur-no');
        buttons[m.choices.indexOf(m.answer)].classList.add('blur-yes');
        return r.wrong();
      }
      b.classList.add('blur-yes');
      r.hit(1 + (last - at) * 0.25); // early bonus; one hit so score, combo and the +n pop agree
      r.next(); // the green card is the feedback
    }, 'pick'));
    r.pad.append(...buttons);
  },
};
