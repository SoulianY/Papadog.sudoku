// 분석 · 블록 덜기: tap away blocks; the ones above fall down. Make the stacks match the target exactly.
import { h, onTap } from '../ui.js';
import { int, sample } from '../rand.js';

export const COLORS = ['#ec4a32', '#ffd23f', '#3a6fe0', '#58c561'];

// Columns are lists of colour indexes, bottom first. The target keeps some blocks of each column in order.
export function make(level, rng) {
  const cols = Math.min(5, 3 + Math.floor(level / 4)), height = Math.min(6, 3 + Math.floor(level / 3)), colors = level >= 5 ? 4 : 3;
  for (;;) {
    const start = Array.from({ length: cols }, () => Array.from({ length: int(rng, Math.max(2, height - 1), height) }, () => int(rng, 0, colors - 1)));
    const target = start.map((col) => sample(rng, col.map((_, i) => i), int(rng, 1, col.length)).sort((a, b) => a - b).map((i) => col[i]));
    const removals = start.reduce((n, col, i) => n + col.length - target[i].length, 0);
    if (removals >= Math.min(2 + Math.floor(level / 2), 6) && !start.every((col, i) => col.join() === target[i].join())) return { start, target };
  }
}

// Can `want` still be reached from `col` by removing blocks? (it must be a subsequence)
export function reachable(col, want) {
  let j = 0;
  for (const c of col) if (c === want[j]) j++;
  return j === want.length;
}

export default {
  id: 'drop', cat: 'analysis', name: '블록 덜기', who: 'raccoon',
  thumb: `<svg viewBox="0 0 7 7"><g stroke="#1a1030" stroke-width=".25" stroke-linejoin="round">${[[1, 5, 0], [1, 4, 2], [3, 5, 1], [3, 4, 3], [3, 3, 0], [5, 5, 2]].map(([x, y, c]) => `<rect x="${x - 0.5}" y="${y - 0.5}" width="1.5" height="1" rx=".25" fill="${COLORS[c]}"/>`).join('')}</g></svg>`,
  desc: '블록을 빼서 떨어뜨려 보기와 똑같이 만들기',
  line: '필요 없는 블록을 톡!<br>보기와 똑같이 만들어', hint: '블록을 빼면 위의 블록이 떨어져요',
  round(r) {
    const m = make(r.level, r.rng), n = m.start.length;
    const H = Math.max(...m.start.map((c) => c.length));
    const mini = (cols, size, gap = 6) => h('div.stacks', { style: { '--s': `${size}px`, '--g': `${gap}px`, height: `${H * size}px` } },
      cols.map((col) => h('div.stack', {}, col.map((c) => h('i', { style: { background: COLORS[c] } })))));
    const cols = m.start.map((c) => [...c]);
    const q = h('div.q', {}, '이 모양으로!'), goal = mini(m.target, 14), box = h('div.tilebox', { style: { padding: '6px 10px' } }, goal);
    const board = h('div');
    r.stage.append(q, box, board);
    // Blocks as big as the stage allows (48px+ when it fits); spare width goes to the gaps so each column's touch strip is 48px+ wide.
    const W = r.stage.clientWidth, room = r.stage.clientHeight - q.offsetHeight - box.offsetHeight - 20 - 3;
    const size = Math.min(52, Math.floor(room / H), Math.floor((W - (n - 1) * 6) / n));
    const gap = Math.max(6, Math.min(48 - size, Math.floor((W - n * size) / (n - 1))));
    const shake = (...list) => list.forEach((el) => { el.classList.remove('drop-bad'); void el.offsetWidth; el.classList.add('drop-bad'); });
    const draw = () => {
      board.replaceChildren(mini(cols, size, gap));
      board.querySelectorAll('.stack').forEach((st, x) => st.querySelectorAll('i').forEach((el, y) => onTap(el, () => {
        if (!r.live) return;
        cols[x].splice(y, 1);
        draw();
        // A wrong tap shows which column broke: that column and its target shake red.
        if (!reachable(cols[x], m.target[x])) { shake(board.querySelectorAll('.stack')[x], goal.children[x]); return r.wrong(); }
        if (cols.every((c, i) => c.join() === m.target[i].join())) { box.classList.add('drop-done'); r.right(); }
      })));
    };
    draw();
  },
};
