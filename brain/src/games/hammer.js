// 숫자 · 덧셈 망치: knock out number blocks until the blocks left add up to the target exactly.
import { h, onTap } from '../ui.js';
import { int, sample } from '../rand.js';

const LINE = '#2a1d48';
// Block colour by value (yellow takes dark digits).
const BLOCK = ['#f05a3c', '#3f7be6', '#ffc533', '#3cbf74', '#a45be8'];
const INK = { '#ffc533': LINE };
// A wobbly tower: each floor sits a little left or right of the one below.
const SHIFT = [-12, 10, -4, 14, -10, 6, -14];

// Hammer lying flat, head on the left (its striking face at x≈3), handle end at the right.
const HAMMER = `<g stroke="${LINE}" stroke-width="4" stroke-linejoin="round">
  <rect x="40" y="53" width="76" height="14" rx="7" fill="#d39257"/>
  <rect x="8" y="30" width="40" height="60" rx="10" fill="#aab3c8"/>
  <rect x="3" y="38" width="12" height="44" rx="5" fill="#7f89a3"/>
  <rect x="44" y="42" width="10" height="36" rx="4" fill="#7f89a3"/>
</g>
<path d="M50 58h56M22 40v34" stroke="#fff" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>`;
// A comic "bang" star where the hammer lands.
const BANG = `<svg viewBox="0 0 100 100"><path d="M50 4l10 26 28-10-14 24 24 12-27 6 6 28-23-16-16 22-4-28-28 4 18-21L4 32l29-1z"
  fill="#fff3a6" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="50" r="13" fill="#fff"/></svg>`;

export function make(level, rng) {
  const n = Math.min(7, 3 + Math.floor(level / 2));
  const nums = Array.from({ length: n }, () => int(rng, 1, level < 5 ? 6 : 9));
  const keep = sample(rng, nums.map((_, i) => i), int(rng, 2, n - 1));
  return { nums, target: keep.reduce((s, i) => s + nums[i], 0) };
}

const color = (v) => BLOCK[v % BLOCK.length];

export default {
  id: 'hammer', cat: 'number', name: '덧셈 망치', who: 'raccoon',
  thumb: `<svg viewBox="0 0 100 100"><g stroke="${LINE}" stroke-width="4" stroke-linejoin="round">
    <rect x="10" y="66" width="44" height="28" rx="8" fill="#3cbf74"/><rect x="20" y="36" width="44" height="28" rx="8" fill="#3f7be6"/>
    <rect x="8" y="6" width="44" height="28" rx="8" fill="#ffc533"/></g>
    <g font-family="G, sans-serif" font-size="21" font-weight="700" text-anchor="middle"><text x="32" y="88" fill="#fff">2</text>
    <text x="42" y="58" fill="#fff">3</text><text x="30" y="28" fill="${LINE}">5</text></g>
    <g transform="translate(55 22) rotate(35) scale(.42) translate(-3 -60)">${HAMMER.replaceAll('stroke-width="4"', 'stroke-width="8"')}</g></svg>`,
  desc: '블록을 쳐내서 남은 수의 합을 목표에 맞추기',
  line: '필요 없는 블록을 쾅!<br>남은 수의 합이 목표가 되게', hint: '너무 많이 치면 되돌릴 수 없어요',
  round(r) {
    const m = make(r.level, r.rng);
    const left = new Set(m.nums.map((_, i) => i));
    const sum = () => [...left].reduce((s, i) => s + m.nums[i], 0);

    const now = h('b', {}, '?');
    const chip = h('div.hm-now', {}, h('small', {}, '남은 합'), now);
    const goal = h('div.hm-goal', {}, h('div.hm-sign', {}, h('small', {}, '목표'), h('b', {}, String(m.target))), chip);
    const hammer = h('div.hm-hammer', { html: `<svg viewBox="0 0 120 100">${HAMMER}</svg>` });
    const blocks = m.nums.map((v, i) => h('div.hm-nblock', {
      style: { '--b': color(v), '--x': `${SHIFT[i]}px`, color: INK[color(v)] ?? '#fff' },
    }, String(v)));
    const tower = h('div.hm-tower', {}, blocks);
    r.stage.append(goal, tower, hammer);

    // Park the hammer beside a block (right edge, vertical middle).
    const aim = (el) => {
      const s = r.stage.getBoundingClientRect(), b = el.getBoundingClientRect();
      hammer.style.left = `${b.right - s.left - 6}px`;
      hammer.style.top = `${b.top - s.top + b.height / 2 - hammer.offsetHeight * 0.6}px`;
    };
    requestAnimationFrame(() => aim(blocks[Math.floor(blocks.length / 2)]));

    const smash = (el) => {
      aim(el);
      hammer.firstElementChild.animate(
        [{ transform: 'rotate(24deg)' }, { transform: 'rotate(-10deg)', offset: 0.3 }, { transform: 'rotate(24deg)' }],
        { duration: 300, easing: 'cubic-bezier(.3,0,.3,1)' });
      const s = r.stage.getBoundingClientRect(), b = el.getBoundingClientRect();
      const x = b.left - s.left, y = b.top - s.top, w = b.width, ht = b.height;
      // Bang at the point of impact.
      const bang = h('div.hm-bang', { html: BANG, style: { left: `${x + w}px`, top: `${y + ht / 2}px` } });
      r.stage.append(bang);
      bang.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.15)', opacity: 1, offset: 0.5 },
        { transform: 'translate(-50%,-50%) scale(1.3)', opacity: 0 }], { duration: 320, delay: 70, fill: 'both' }).onfinish = () => bang.remove();
      // Four chunks fly off, away from the hammer.
      for (let k = 0; k < 4; k++) {
        const cx = k % 2, cy = k >> 1;
        const bit = h('i.hm-chunk', { style: { left: `${x + (cx * w) / 2}px`, top: `${y + (cy * ht) / 2}px`, width: `${w / 2}px`, height: `${ht / 2}px`, background: el.style.getPropertyValue('--b') } });
        r.stage.append(bit);
        const dx = -40 - 50 * (1 - cx) - 30 * Math.random(), dy = (cy ? 30 : -50) + 30 * Math.random(), turn = (cx ? 1 : -1) * (120 + 160 * Math.random());
        bit.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * 0.6}px, ${dy - 30}px) rotate(${turn * 0.5}deg)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${dx}px, ${dy + 70}px) rotate(${turn}deg)`, opacity: 0 }],
        { duration: 560, delay: 70, easing: 'cubic-bezier(.25,.6,.5,1)', fill: 'both' }).onfinish = () => bit.remove();
      }
      // The block squashes, vanishes, and the floors above drop into its place.
      el.animate([{ transform: 'none' }, { transform: 'scale(1.12, .78)' }], { duration: 70, fill: 'forwards' }).onfinish = () => {
        el.style.visibility = 'hidden';
        const above = blocks.filter((o) => o.isConnected && o !== el && o.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
        el.animate([{ flexBasis: `${ht}px`, minHeight: `${ht}px`, marginTop: getComputedStyle(el).marginTop }, { flexBasis: '0px', minHeight: '0px', marginTop: '0px' }],
          { duration: 170, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' }).onfinish = () => {
          el.remove();
          above.forEach((o) => o.animate([{ transform: 'none' }, { transform: 'translateY(-6px) scale(1.04,.94)', offset: 0.35 }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }));
        };
      };
    };

    blocks.forEach((el, i) => onTap(el, () => {
      if (!r.live || !left.has(i)) return;
      left.delete(i);
      smash(el);
      const s = sum();
      if (s > m.target) return;
      now.textContent = String(s);
      chip.classList.add(s === m.target ? 'ok' : 'no');
      tower.classList.add(s === m.target ? 'win' : 'shake');
      if (s === m.target) r.right(); else r.wrong();
    }));
  },
};
