// 분석 · 블록 세기: count every block in the stack, including the ones hidden underneath. Turn it to look.
import { h, btn, frag } from '../ui.js';
import { blocks, rotate, count } from '../iso.js';
import { int, shuffle } from '../rand.js';

// Height maps: every block stands on the floor or on another block, so hidden blocks can be worked out.
export function make(level, rng) {
  const n = level < 4 ? 2 : level < 7 ? 3 : 4, max = level < 3 ? 2 : level < 8 ? 3 : 4;
  for (;;) {
    const map = Array.from({ length: n }, () => Array.from({ length: n }, () => int(rng, 0, max)));
    const total = count(map);
    if (total < 3 || map.flat().filter(Boolean).length < 2) continue;
    const opts = new Set([total]);
    for (const d of shuffle(rng, [-3, -2, -1, 1, 2, 3])) if (opts.size < 4 && total + d > 0) opts.add(total + d);
    return { map, answer: total, choices: [...opts].sort((a, b) => a - b) };
  }
}

export default {
  id: 'cube', cat: 'analysis', name: '블록 세기', who: 'raccoon',
  thumb: blocks([[2, 1], [1, 0]], { size: 10, colors: ['#7ee0ff', '#1fb8c9', '#0b6c78'] }),
  desc: '쌓인 블록이 모두 몇 개인지 세기',
  line: '블록이 모두 몇 개일까?<br>안 보이는 것도 세어!', hint: '돌리기 버튼으로 다른 쪽도 볼 수 있어요',
  round(r) {
    const m = make(r.level, r.rng);
    let map = m.map;
    const view = h('div.isobox');
    const draw = () => view.replaceChildren(frag(blocks(map, { size: 30, colors: ['#7ee0ff', '#1fb8c9', '#0b6c78'] })));
    draw();
    r.stage.append(h('div.q', {}, '블록은 모두 몇 개?'), view,
      btn('↻ 돌리기', () => { map = rotate(map); draw(); }, 'small turn'));
    for (const c of m.choices) r.pad.append(btn(String(c), () => (c === m.answer ? r.right() : r.wrong())));
  },
};
