// 숫자 · 빨간 공 파란 공: balls pour down a tube into a covered box; which colour went in more often?
import { h, btn } from '../ui.js';
import { int, pick } from '../rand.js';

export function make(level, rng) {
  const total = Math.min(24, 6 + 2 * level);
  const same = rng() < 0.2;
  const diff = same ? 0 : pick(rng, [1, 1, 2, 2, 3].map((d) => Math.max(1, d - (level > 6 ? 1 : 0)))) * pick(rng, [1, -1]);
  let red = (total + diff) / 2;
  if (!Number.isInteger(red)) red = (total + 1 + diff) / 2; // odd totals: one more ball
  const blue = red - diff;
  const seq = Array.from({ length: red + blue }, (_, i) => (i < red ? 'r' : 'b'));
  for (let i = seq.length - 1; i > 0; i--) { const j = int(rng, 0, i); [seq[i], seq[j]] = [seq[j], seq[i]]; }
  return { seq, answer: red > blue ? 'r' : blue > red ? 'b' : '=', gap: Math.max(140, 480 - 34 * level) };
}

export default {
  id: 'balls', cat: 'number', name: '빨간 공 파란 공', who: 'cat',
  thumb: '<svg viewBox="0 0 12 12"><circle cx="4" cy="6" r="3" fill="#ec4a32" stroke="#1a1030" stroke-width=".6"/><circle cx="8.5" cy="7.5" r="3" fill="#3a6fe0" stroke="#1a1030" stroke-width=".6"/></svg>',
  desc: '쏟아지는 공을 세어 어느 색이 많은지 맞히기',
  line: '빨간 공과 파란 공,<br>어느 쪽이 더 많을까?', hint: '상자에 들어간 공은 안 보여요',
  round(r) {
    const m = make(r.level, r.rng);
    const tube = h('div.tube');
    r.stage.append(h('div.q', {}, '어느 색이 더 많을까?'), h('div.pour', {}, tube, h('div.box.px', {}, '?')));
    let i = 0;
    const drop = () => {
      const el = h(`i.ball.${m.seq[i++]}`);
      tube.append(el);
      r.after(700, () => el.remove());
      if (i < m.seq.length) r.after(m.gap, drop);
      else r.after(700, ask);
    };
    const ask = () => {
      r.pad.className = 'pad grid3';
      for (const [k, label] of [['r', '빨강'], ['=', '같다'], ['b', '파랑']]) r.pad.append(btn(label, () => (k === m.answer ? r.right() : r.wrong()), `ans-${k === '=' ? 'eq' : k}`));
    };
    r.after(300, drop);
  },
};
