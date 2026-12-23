// 분석 · 블록 덜기: tap away blocks; the ones above fall down. Make the stacks match the target exactly.
import { h, onTap } from '../ui.js';
import { int, sample } from '../rand.js';

export const COLORS = ['#ec4a32', '#ffd23f', '#3a6fe0', '#58c561'];
const O = '#2a1d48';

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

const block = (x, y, c) => `<rect x="${x}" y="${y}" width="26" height="22" rx="6" fill="${COLORS[c]}" stroke="${O}" stroke-width="4"/><rect x="${x + 6}" y="${y + 5}" width="11" height="4" rx="2" fill="#fff" opacity=".6"/>`;
const HAMMER = `<svg viewBox="0 0 100 100"><g stroke="${O}" stroke-width="5" stroke-linejoin="round"><rect x="44" y="34" width="12" height="60" rx="6" fill="#c98a52"/>
  <rect x="14" y="10" width="72" height="30" rx="9" fill="#8f9bc4"/></g><rect x="22" y="16" width="40" height="6" rx="3" fill="#fff" opacity=".6"/></svg>`;

export default {
  id: 'drop', cat: 'analysis', name: '블록 덜기', who: 'raccoon',
  thumb: `<svg viewBox="0 0 100 100"><rect x="4" y="82" width="92" height="12" rx="6" fill="#6b5fa3" stroke="${O}" stroke-width="4"/>
    ${block(8, 58, 0)}${block(8, 34, 1)}${block(37, 58, 2)}${block(66, 58, 1)}${block(66, 34, 3)}
    <g fill="${COLORS[0]}" stroke="${O}" stroke-width="3" stroke-linejoin="round"><rect x="36" y="42" width="9" height="9" rx="2" transform="rotate(-20 40 46)"/>
    <rect x="56" y="38" width="8" height="8" rx="2" transform="rotate(25 60 42)"/><rect x="47" y="30" width="7" height="7" rx="2"/></g>
    <g transform="translate(54 22) rotate(-135) scale(.38) translate(-50 -25)" stroke="${O}" stroke-width="10.5" stroke-linejoin="round"><rect x="44" y="34" width="12" height="60" rx="6" fill="#c98a52"/><rect x="14" y="10" width="72" height="30" rx="9" fill="#8f9bc4"/></g></svg>`,
  desc: '블록을 빼서 떨어뜨려 보기와 똑같이 만들기',
  line: '필요 없는 블록을 톡!<br>보기와 똑같이 만들어', hint: '블록을 빼면 위의 블록이 떨어져요',
  round(r) {
    const m = make(r.level, r.rng), n = m.start.length;
    const H = Math.max(...m.start.map((c) => c.length));

    // Top: the target silhouette on its own little floor.
    const Ht = Math.max(...m.target.map((c) => c.length)), ms = Math.min(22, Math.floor(100 / Ht));
    const goalCols = m.target.map((col) => h('div.drop-gcol', { style: { width: `${ms + 4}px`, height: `${Ht * (ms + 2)}px` } },
      col.map((c) => h('i', { style: { '--c': COLORS[c], height: `${ms}px` } }))));
    const goal = h('div.drop-goal', {}, h('div.drop-chip', {}, '이 모양으로!'), h('div.drop-mini', {}, ...goalCols));
    const tower = h('div.drop-tower');
    r.stage.append(goal, tower);

    // Bottom: the tower, as big as fits. Each column is a touch strip wider than its blocks.
    const room = r.stage.clientHeight - goal.offsetHeight - 12 - 30;
    const pitch = Math.min(76, Math.floor((r.stage.clientWidth - 8) / n));
    const bw = Math.min(68, pitch - 6), bh = Math.min(64, Math.floor(room / H));
    tower.style.setProperty('--bw', `${bw}px`);
    tower.style.setProperty('--bh', `${bh}px`);
    const cols = m.start.map((c) => [...c]);
    const els = cols.map((col) => col.map((c) => h('i', { style: { '--c': COLORS[c] } })));
    const colEls = els.map((list) => h('div.drop-col', { style: { width: `${pitch}px`, height: `${H * bh}px` } }, ...list));
    const place = (x) => els[x].forEach((el, y) => { el.style.bottom = `${y * bh}px`; });
    tower.append(h('div.drop-cols', {}, ...colEls), h('div.drop-floor', { style: { width: `${n * pitch + 12}px` } }));
    els.forEach((_, x) => place(x));

    const strike = (col, el) => {
      const top = el.offsetTop;
      col.append(h('div.drop-hammer', { style: { top: `${top - bh * 0.55}px`, '--hs': `${Math.round(bh * 0.9)}px` }, html: HAMMER }));
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + Math.random() * 0.6;
        col.append(h('b.drop-bit', { style: { top: `${top + bh / 2}px`, '--c': el.style.getPropertyValue('--c'),
          '--dx': `${Math.cos(a) * bw * 0.8}px`, '--dy': `${Math.sin(a) * bh * 0.7 - 10}px`, '--r': `${int(Math.random, -180, 180)}deg` } }));
      }
      col.querySelectorAll('.drop-hammer, .drop-bit').forEach((fx) => fx.addEventListener('animationend', () => fx.remove(), { once: true }));
    };
    // Blocks above the gap fall with gravity: measure, move, then play the fall from where they were (FLIP).
    const fall = (x) => {
      const before = els[x].map((el) => el.getBoundingClientRect().top);
      els[x].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
      place(x);
      els[x].forEach((el, y) => {
        const dy = before[y] - el.getBoundingClientRect().top;
        if (Math.abs(dy) < 1) return;
        el.animate([
          { transform: `translateY(${dy}px)`, easing: 'cubic-bezier(.5,0,1,.6)' },
          { transform: 'translateY(0)', offset: 0.7, easing: 'ease-out' },
          { transform: 'translateY(-5px) scaleY(.96)', offset: 0.85, easing: 'ease-in' },
          { transform: 'translateY(0)' },
        ], { duration: 280, delay: 40, fill: 'backwards' });
      });
    };
    const shake = (...list) => list.forEach((el) => { el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); });

    els.forEach((list, x) => list.forEach((el) => onTap(el, () => {
      if (!r.live) return;
      const y = els[x].indexOf(el);
      if (y < 0) return;
      cols[x].splice(y, 1);
      els[x].splice(y, 1);
      navigator.vibrate?.(12);
      strike(colEls[x], el);
      el.classList.add('gone');
      el.addEventListener('animationend', () => el.remove(), { once: true });
      fall(x);
      if (!reachable(cols[x], m.target[x])) { shake(colEls[x], goalCols[x]); return r.wrong(); }
      if (cols.every((c, i) => c.join() === m.target[i].join())) {
        goal.classList.add('done');
        r.right();
      }
    })));
  },
};
