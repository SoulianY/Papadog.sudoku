// 숫자 · 빨간 공 파란 공: balls pour down a tube into a frosted box; which colour went in more often?
// Colours show only in the tube: inside the box every ball is the same grey blur, so the pile can't be counted.
// After the answer the box clears and both counts show, then the round ends.
import { h, btn } from '../ui.js';
import { int, pick } from '../rand.js';

// The pile in the box, in px from the box's bottom centre (box is the pour's full 170px width).
const D = 21; // ball size in the box
const ROWS = [7, 6, 7, 6]; // hex-packed rows, bottom first (26 places ≥ 24 balls)
const FLOOR = 8 + D / 2; // centre of the bottom row above the box floor

export function make(level, rng) {
  const total = Math.min(24, 6 + 2 * level);
  const same = rng() < 0.2;
  const diff = same ? 0 : pick(rng, [1, 1, 2, 2, 3].map((d) => Math.max(1, d - (level > 6 ? 1 : 0)))) * pick(rng, [1, -1]);
  let red = (total + diff) / 2;
  if (!Number.isInteger(red)) red = (total + 1 + diff) / 2; // odd totals: one more ball
  const blue = red - diff;
  const seq = Array.from({ length: red + blue }, (_, i) => (i < red ? 'r' : 'b'));
  for (let i = seq.length - 1; i > 0; i--) { const j = int(rng, 0, i); [seq[i], seq[j]] = [seq[j], seq[i]]; }
  // Where each ball comes to rest: rows fill from the bottom, places within a row in random order.
  const slots = [];
  ROWS.forEach((n, row) => {
    const xs = Array.from({ length: n }, (_, c) => (c - (n - 1) / 2) * D);
    for (let i = xs.length - 1; i > 0; i--) { const j = int(rng, 0, i); [xs[i], xs[j]] = [xs[j], xs[i]]; }
    for (const x of xs) slots.push([x, FLOOR + row * D * Math.sqrt(3) / 2]);
  });
  return { seq, red, blue, slots: slots.slice(0, seq.length), answer: red > blue ? 'r' : blue > red ? 'b' : '=', gap: Math.max(140, 480 - 34 * level) };
}

export default {
  id: 'balls', cat: 'number', name: '빨간 공 파란 공', who: 'cat',
  thumb: '<svg viewBox="0 0 12 12"><circle cx="4" cy="6" r="3" fill="#ec4a32" stroke="#1a1030" stroke-width=".6"/><circle cx="8.5" cy="7.5" r="3" fill="#3a6fe0" stroke="#1a1030" stroke-width=".6"/></svg>',
  desc: '쏟아지는 공을 세어 어느 색이 많은지 맞히기',
  line: '빨간 공과 파란 공,<br>어느 쪽이 더 많을까?', hint: '상자 안은 흐려요. 관을 지날 때 세요',
  round(r) {
    const m = make(r.level, r.rng);
    const tube = h('div.tube'), pile = h('div.balls-pile');
    const pour = h('div.pour', {}, tube, pile, h('div.box', {}, '?'));
    r.stage.append(h('div.q', {}, '어느 색이 더 많을까?'), pour);
    let i = 0;
    const drop = () => {
      const [x, y] = m.slots[i];
      const el = h(`i.balls-ball.${m.seq[i++]}`, { style: { left: `calc(50% + ${x - D / 2}px)`, bottom: `${y - D / 2}px` } });
      pile.append(el);
      // Offsets from the resting place: in at the top of the tube, out at its bottom (52% down), then onto the pile.
      const H = pour.clientHeight, rest = H - y, exit = 0.52 * H;
      const t = 700;
      el.animate([
        { transform: `translate(${-x}px, ${-15 - rest}px) scale(1.43)`, easing: 'cubic-bezier(.45, 0, .9, .6)' },
        { transform: `translate(${-x}px, ${exit - rest}px) scale(1.43)`, offset: 0.62, easing: 'cubic-bezier(.2, .6, .5, 1)' },
        { transform: 'translate(0, 0)', offset: 0.86, easing: 'ease-out' },
        { transform: 'translate(0, -3px)', offset: 0.93, easing: 'ease-in' },
        { transform: 'translate(0, 0)' },
      ], { duration: t, fill: 'forwards' });
      r.after(t * 0.62, () => el.classList.add('balls-in')); // out of the tube: behind the frosted box
      if (i < m.seq.length) r.after(m.gap, drop);
      else r.after(t + 60, ask);
    };
    const ask = () => {
      r.pad.className = 'pad grid3';
      const keys = [['r', '빨강'], ['=', '같다'], ['b', '파랑']];
      const pads = keys.map(([k, label]) => btn(label, () => answer(k), `ans-${k === '=' ? 'eq' : k}`));
      r.pad.append(...pads);
      const answer = (k) => {
        if (!r.live) return;
        pads.forEach((b) => { b.disabled = true; });
        pads[keys.findIndex(([key]) => key === m.answer)].classList.add('balls-hit');
        const count = (c, n) => h(`div.balls-count.${c}${m.answer === c || m.answer === '=' ? '.win' : ''}`, {}, h(`i.balls-dot.${c}`), String(n));
        pour.append(count('r', m.red), count('b', m.blue));
        pour.classList.add('balls-open');
        r.after(800, () => (k === m.answer ? r.right() : r.wrong())); // let the counts be seen first
      };
    };
    r.after(300, drop);
  },
};
