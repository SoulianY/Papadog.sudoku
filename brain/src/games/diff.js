// 지각 · 틀린 곳 찾기: picture A on top, picture B below; tap every place where B differs from A.
import { h, onTap } from '../ui.js';
import { sprite, ANIMALS } from '../art.js';
import { pick, sample } from '../rand.js';

// One village scene in a 300×200 view box. Each slot is a spot that can hold one of a few drawings
// (null = nothing there); picture B swaps the drawing in `diffs` slots. x, y is the spot's centre and
// box [left, top, right, bottom] (around the centre) covers every drawing the slot can hold: the tap area.
export const W = 300, H = 200;
const ON_GRASS = ANIMALS.filter((id) => id !== 'fish');
const SQ = (n) => [-n, -n, n, n];
export const SLOTS = [
  { x: 42, y: 38, box: SQ(26), opts: ['sunY', 'sunO', null] },
  { x: 122, y: 32, box: [-32, -20, 30, 16], opts: ['cloud', 'cloudS', null] },
  { x: 236, y: 26, box: [-32, -20, 30, 16], opts: ['cloud', 'birds', null] },
  { x: 178, y: 60, box: [-18, -16, 18, 47], opts: ['balR', 'balY', null] },
  { x: 70, y: 92, box: [-25, -34, 25, 22], opts: ['treeR', 'treeA', 'treeP'] },
  { x: 266, y: 70, box: [-13, -32, 23, 19], opts: ['chim', 'chimS', null] },
  { x: 245, y: 86, box: [-40, -23, 40, 16], opts: ['roofR', 'roofB', 'roofG'] },
  { x: 229, y: 118, box: SQ(18), opts: ['winY', 'winB', null] },
  { x: 259, y: 134, box: SQ(18), opts: ['doorB', 'doorR', 'doorG'] },
  { x: 116, y: 118, box: SQ(18), opts: ['bfP', 'bfB', null] },
  { x: 30, y: 172, box: SQ(18), opts: ['flR', 'flY', 'flP', null] },
  { x: 108, y: 178, box: SQ(18), opts: ['flR', 'flY', 'flP', null] },
  { x: 154, y: 152, box: SQ(22), opts: ON_GRASS },
  { x: 200, y: 174, box: SQ(20), opts: ON_GRASS },
];
export const PAD = 6; // reach beyond the box, so the smallest area is 48 units (about 50px) across

export function make(level, rng) {
  const a = SLOTS.map((s) => pick(rng, s.opts));
  const diffs = sample(rng, SLOTS.map((_, i) => i), Math.min(5, 2 + Math.floor(level / 3)));
  const b = [...a];
  for (const i of diffs) b[i] = pick(rng, SLOTS[i].opts.filter((o) => o !== a[i]));
  return { a, b, diffs, flip: rng() < 0.5 };
}

// The difference a tap at (x, y) in view-box units lands on: one whose area it is in (or nearest to),
// unfound ones first, then the nearest centre; -1 if none.
export function hitAt(m, x, y, found = new Set()) {
  const ux = m.flip ? W - x : x;
  let best = -1, key = Infinity;
  for (const i of m.diffs) {
    const { x: cx, y: cy, box: [l, t, r, b] } = SLOTS[i];
    const out = Math.hypot(Math.max(cx + l - ux, 0, ux - cx - r), Math.max(cy + t - y, 0, y - cy - b));
    if (out > PAD) continue;
    const k = (found.has(i) ? 1e6 : 0) + out * 1000 + Math.hypot(cx - ux, cy - y);
    if (k < key) { key = k; best = i; }
  }
  return best;
}

// ── drawings, each around its slot's centre ──
const O = '#2a1d48';
const rays = Array.from({ length: 8 }, (_, i) => {
  const t = (i * Math.PI) / 4, c = Math.cos(t), s = Math.sin(t);
  return `M${(18 * c).toFixed(1)} ${(18 * s).toFixed(1)}L${(24 * c).toFixed(1)} ${(24 * s).toFixed(1)}`;
}).join('');
const sun = (c) => `<path d="${rays}" stroke-width="3"/><circle r="13" fill="${c}"/><circle cx="-4" cy="-4" r="3.5" fill="#fff" opacity=".6" stroke="none"/>`;
const CLOUD = 'M-24 10C-34 10-33-4-22-3-20-14-4-16 0-7 6-16 22-12 20-1 30-1 30 10 22 10Z';
const balloon = (c) => `<path d="M0 15q-5 10 1 18t-1 13" fill="none" stroke-width="1.5"/><path d="M-3 16.5h6l-3-4z" fill="${c}"/>
  <ellipse rx="11" ry="14" fill="${c}"/><ellipse cx="-4" cy="-6" rx="2.6" ry="4.5" fill="#fff" opacity=".6" stroke="none"/>`;
const TRUNK = '<rect x="-5" y="8" width="10" height="40" rx="2" fill="#a8683a"/>';
const roof = (c) => `<path d="M-38 14L0-21 38 14Z" fill="${c}"/>`;
const win = (c) => `<rect x="-9" y="-9" width="18" height="18" rx="3" fill="${c}"/><path d="M0-9V9M-9 0H9" stroke-width="1.6"/>`;
const door = (c) => `<path d="M-8 16V-8a8 8 0 0 1 16 0V16Z" fill="${c}"/><circle cx="4" cy="4" r="1.7" fill="${O}" stroke="none"/>`;
const fly = (c) => `<ellipse cx="-7" cy="-4" rx="7" ry="8" fill="${c}" transform="rotate(-20 -7 -4)"/><ellipse cx="7" cy="-4" rx="7" ry="8" fill="${c}" transform="rotate(20 7 -4)"/>
  <ellipse cx="-5" cy="6" rx="5" ry="5" fill="${c}"/><ellipse cx="5" cy="6" rx="5" ry="5" fill="${c}"/>
  <path d="M0-8V12M0-8l-4-6M0-8l4-6" fill="none" stroke-width="2.2"/>`;
const petals = Array.from({ length: 5 }, (_, i) => {
  const t = (i * 2 * Math.PI) / 5 - Math.PI / 2;
  return [(5.5 * Math.cos(t)).toFixed(1), (-6 + 5.5 * Math.sin(t)).toFixed(1)];
});
const flower = (c) => `<path d="M0-2V16" stroke-width="2.2"/><path d="M0 11q7-7 10-2-5 5-10 2z" fill="#5cbf4a" stroke-width="1.5"/>
  ${petals.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="${c}"/>`).join('')}<circle cy="-6" r="3" fill="#ffd23f"/>`;

const ART = {
  sunY: sun('#ffd23f'), sunO: sun('#ff8a3c'),
  cloud: `<path d="${CLOUD}" fill="#fff"/>`, cloudS: `<path d="${CLOUD}" fill="#fff" transform="scale(.62)" stroke-width="3.2"/>`,
  birds: '<path d="M-18-4q5-6 9 0 4-6 9 0M2 6q5-6 9 0 4-6 9 0" fill="none" stroke-width="2.4"/>',
  balR: balloon('#ff5b6e'), balY: balloon('#ffd23f'),
  treeR: `${TRUNK}<circle cy="-4" r="24" fill="#5cbf4a"/><ellipse cx="-9" cy="-14" rx="6" ry="4" fill="#fff" opacity=".35" stroke="none"/>`,
  treeA: `${TRUNK}<circle cy="-4" r="24" fill="#5cbf4a"/>${[[-10, -10], [8, -14], [11, 4], [-6, 8], [0, -2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#ff4b5c" stroke-width="1.5"/>`).join('')}`,
  treeP: `${TRUNK}<path d="M0-32L17-8H8L22 14H-22L-8-8H-17Z" fill="#2f9a5a"/>`,
  chim: '<rect x="-5.5" y="-10" width="11" height="28" rx="1.5" fill="#c9603a"/>',
  chimS: '<rect x="-5.5" y="-10" width="11" height="28" rx="1.5" fill="#c9603a"/><circle cx="8" cy="-16" r="4" fill="#fff"/><circle cx="14" cy="-25" r="5.5" fill="#fff"/>',
  roofR: roof('#ec4a32'), roofB: roof('#3a6fe0'), roofG: roof('#2f9a5a'),
  winY: win('#ffe27a'), winB: win('#8fd3ff'),
  doorB: door('#b9763a'), doorR: door('#ff5b6e'), doorG: door('#5cbf4a'),
  bfP: fly('#ff8fc8'), bfB: fly('#6ab8ff'),
  flR: flower('#ff4b5c'), flY: flower('#ffd23f'), flP: flower('#a774ff'),
};
// Sprites (viewBox 100, stroke 4) shrink to slot size inside a group that does not pass on the scene's stroke.
const art = (id, half) => ART[id] ?? `<g stroke="none">${sprite(id, 2 * half - 2).replace('<svg ', `<svg x="${1 - half}" y="${1 - half}" `)}</g>`;

const BG = `<rect width="${W}" height="${H}" fill="#bfe6ff" stroke="none"/>
  <path d="M-4 118C50 96 110 98 160 114S250 102 304 110V204H-4Z" fill="#a6db7e"/>
  <path d="M-4 144C70 132 190 134 304 146V204H-4Z" fill="#7cc65a"/>
  <rect x="215" y="96" width="60" height="54" rx="3" fill="#fff3dc"/>`;

export function scene(values, flip) {
  const items = SLOTS.map((s, i) => (values[i] ? `<g transform="translate(${s.x} ${s.y})">${art(values[i], s.box[2])}</g>` : '')).join('');
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><g stroke="${O}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${flip ? ` transform="matrix(-1 0 0 1 ${W} 0)"` : ''}>${BG}${items}</g></svg>`;
}

const THUMB = `<svg viewBox="0 0 100 100"><g stroke="${O}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
  <rect x="12" y="6" width="76" height="40" rx="9" fill="#bfe6ff"/><path d="M12 34Q36 22 58 31T88 29V37A9 9 0 0 1 79 46H21A9 9 0 0 1 12 37Z" fill="#7cc65a"/>
  <circle cx="32" cy="21" r="7" fill="#ffd23f"/><rect x="12" y="6" width="76" height="40" rx="9" fill="none"/>
  <rect x="12" y="54" width="76" height="40" rx="9" fill="#bfe6ff"/><path d="M12 82Q36 70 58 79T88 77V85A9 9 0 0 1 79 94H21A9 9 0 0 1 12 85Z" fill="#7cc65a"/>
  <rect x="12" y="54" width="76" height="40" rx="9" fill="none"/><circle cx="32" cy="69" r="11" fill="none" stroke="#ff3b5c" stroke-width="4.5"/></g></svg>`;

export default {
  id: 'diff', cat: 'perception', name: '틀린 곳 찾기', who: 'cat',
  thumb: THUMB,
  desc: '위아래 그림에서 다른 곳을 모두 찾기',
  line: '위아래 그림에서<br>다른 곳을 찾아 톡!', hint: '어느 그림을 눌러도 돼요',
  round(r) {
    const m = make(r.level, r.rng);
    const w = Math.floor(Math.min(r.stage.clientWidth - 4, ((r.stage.clientHeight - 84) / 2) * (W / H), 420));
    const k = w / W; // px per view-box unit
    const pics = [m.a, m.b].map((v, n) => h(`div.pic.${n ? 'b' : 'a'}`, { style: { width: `${w}px`, height: `${Math.round(w * (H / W))}px` }, html: scene(v, m.flip) }));
    const found = new Set();
    const chips = m.diffs.map(() => h('i'));
    const num = h('b', {}, m.diffs.length);
    const left = h('div.left', {}, h('span', {}, '남은 곳'), num, h('div.chips', {}, chips));
    // Effects sit on top of a picture, positioned in view-box units.
    const at = (pic, x, y, cls, [w, ht], kids = []) => {
      const el = h(`div.${cls}`, { style: { left: `${x * k}px`, top: `${y * k}px`, width: `${w}px`, height: `${ht}px` } }, kids);
      pic.append(el);
      return el;
    };
    const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    pics.forEach((pic) => onTap(pic, (e) => {
      if (!r.live) return;
      const box = pic.getBoundingClientRect();
      const x = ((e.clientX - box.left) / box.width) * W, y = ((e.clientY - box.top) / box.height) * H;
      const i = hitAt(m, x, y, found);
      if (i >= 0 && found.has(i)) return;
      if (i < 0) {
        at(pic, x, y, 'miss', [34, 34]).addEventListener('animationend', (ev) => ev.target.remove());
        kick(pic, 'shake');
        return r.miss();
      }
      found.add(i);
      // the ring hugs the slot's area; the area is mirrored with the picture
      const { x: sx, y: sy, box: [l, t, rr, b] } = SLOTS[i];
      const mx = sx + (l + rr) / 2, cx = m.flip ? W - mx : mx, cy = sy + (t + b) / 2;
      for (const p of pics) {
        at(p, cx, cy, 'ring', [Math.round((rr - l + 8) * k), Math.round((b - t + 8) * k)]);
        at(p, cx, cy, 'burst', [0, 0], Array.from({ length: 8 }, (_, j) => h('i', { style: { '--a': `${j * 45 + 20}deg` } })))
          .addEventListener('animationend', (ev) => ev.target === ev.currentTarget.lastChild && ev.currentTarget.remove());
      }
      chips[found.size - 1].className = 'on';
      num.textContent = m.diffs.length - found.size;
      kick(left, 'tick');
      r.hit(0.5);
      if (found.size === m.diffs.length) { left.classList.add('done'); r.after(550, () => r.next()); }
    }));
    r.stage.append(pics[0], pics[1], left);
  },
};
