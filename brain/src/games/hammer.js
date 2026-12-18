// 숫자 · 덧셈 망치: knock out number blocks until the blocks left add up to the target exactly.
import { h, onTap } from '../ui.js';
import { int, sample } from '../rand.js';

const BLOCK = ['#ec4a32', '#3a6fe0', '#f2b21b', '#58c561', '#b44be8'];
const INK = { '#f2b21b': '#5a3a00' };

export function make(level, rng) {
  const n = Math.min(7, 3 + Math.floor(level / 2));
  const nums = Array.from({ length: n }, () => int(rng, 1, level < 5 ? 6 : 9));
  const keep = sample(rng, nums.map((_, i) => i), int(rng, 2, n - 1));
  return { nums, target: keep.reduce((s, i) => s + nums[i], 0) };
}

export default {
  id: 'hammer', cat: 'number', name: '덧셈 망치', who: 'raccoon',
  thumb: '<svg viewBox="0 0 12 12" shape-rendering="crispEdges"><path d="M2 1h8v3h-8zM2 5h8v3h-8zM2 9h8v3h-8z" fill="#1a1030"/><path d="M3 2h6v1h-6z" fill="#ec4a32"/><path d="M3 6h6v1h-6z" fill="#3a6fe0"/><path d="M3 10h6v1h-6z" fill="#58c561"/></svg>',
  desc: '블록을 쳐내서 남은 수의 합을 목표에 맞추기',
  line: '필요 없는 블록을 쾅!<br>남은 수의 합이 목표가 되게', hint: '너무 많이 치면 되돌릴 수 없어요',
  round(r) {
    const m = make(r.level, r.rng);
    const left = new Set(m.nums.map((_, i) => i));
    const sum = () => [...left].reduce((s, i) => s + m.nums[i], 0);
    const tower = h('div.tower', {}, m.nums.map((v, i) => {
      const el = h('div.nblock.px', { style: { '--b': BLOCK[v % BLOCK.length], color: INK[BLOCK[v % BLOCK.length]] ?? '#fff' } }, String(v));
      onTap(el, () => {
        if (!r.live || !left.has(i)) return;
        left.delete(i);
        el.classList.add('gone');
        const s = sum();
        if (s === m.target) r.right(); else if (s < m.target || !left.size) r.wrong();
      });
      return el;
    }));
    r.stage.append(h('div.q', {}, '합이 이 수가 되게!'), h('div.big.px', {}, String(m.target)), tower);
  },
};
