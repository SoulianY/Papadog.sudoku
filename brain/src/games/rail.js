// 지각 · 기찻길 잇기: drag the right track pieces into the gaps so the train runs from 출발역 back up to 도착역.
import { h, onTap } from '../ui.js';
import { int, shuffle, pick } from '../rand.js';

export const PIECES = ['ns', 'ew', 'ne', 'nw', 'es', 'sw'];
const key = (a, b) => 'nesw'.split('').filter((d) => d === a || d === b).join('');
const dirTo = (a, b) => (b.x > a.x ? 'e' : b.x < a.x ? 'w' : b.y > a.y ? 's' : 'n');

// From (x, 0) down to row d inside columns lo..hi: a run across each row, then one step down.
function descend(rng, x, lo, hi, d) {
  const out = [{ x, y: 0 }];
  for (let y = 0; y < d; y++) {
    const tx = int(rng, lo, hi);
    while (x !== tx) { x += tx > x ? 1 : -1; out.push({ x, y }); }
    out.push({ x, y: y + 1 });
  }
  return out;
}

// Both stations sit above the top row. The track goes down on one side of the map, crosses along
// row d and comes back up on the other side, so it never meets itself. Each path cell is a piece
// joining the side it comes in from and the side it leaves by (the stations are to the north).
export function make(level, rng) {
  const cols = level < 5 ? 4 : 5, rows = level < 4 ? 5 : 6;
  const m = int(rng, 0, cols - 2), d = int(rng, rows - 2, rows - 1);
  const down = descend(rng, int(rng, 0, m), 0, m, d);
  const up = descend(rng, int(rng, m + 1, cols - 1), m + 1, cols - 1, d).reverse();
  const cells = [...down];
  for (let x = down.at(-1).x + 1; x < up[0].x; x++) cells.push({ x, y: d });
  cells.push(...up);
  if (rng() < 0.5) for (const c of cells) c.x = cols - 1 - c.x;
  const last = cells.length - 1;
  const path = cells.map((c, i) => ({ ...c, piece: key(i ? dirTo(c, cells[i - 1]) : 'n', i < last ? dirTo(c, cells[i + 1]) : 'n') }));
  // Gaps never touch each other, so the neighbours' open ends pick exactly one piece for each gap.
  const want = Math.min(4, 1 + Math.floor(level / 3)), gaps = [];
  for (const c of shuffle(rng, path)) {
    if (gaps.length < want && !gaps.some((g) => Math.abs(g.x - c.x) + Math.abs(g.y - c.y) === 1)) gaps.push(c);
  }
  const tray = shuffle(rng, [...gaps.map((g) => g.piece), ...Array.from({ length: level < 3 ? 1 : 2 }, () => pick(rng, PIECES))]);
  return { cols, rows, start: path[0].x, goal: path[last].x, path, gaps, tray };
}

const INK = '#2a1d48';
const f = (n) => Math.round(n * 10) / 10;
// One track piece on a 100×100 cell: gravel bed, sleepers, two rails. Drawn once as ns / nw and turned.
function track(piece) {
  const straight = piece === 'ns' || piece === 'ew';
  const turn = { ns: 0, ew: 90, nw: 0, ne: 90, es: 180, sw: 270 }[piece];
  let bed, rails, ties;
  if (straight) {
    bed = 'M50 0V100';
    rails = 'M36 0V100M64 0V100';
    ties = [10, 30, 50, 70, 90].map((y) => `M25 ${y}H75`).join('');
  } else {
    const arc = (r) => `M${r} 0A${r} ${r} 0 0 1 0 ${r}`;
    bed = arc(50);
    rails = arc(36) + arc(64);
    ties = [11.25, 33.75, 56.25, 78.75].map((a) => {
      const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
      return `M${f(25 * c)} ${f(25 * s)}L${f(75 * c)} ${f(75 * s)}`;
    }).join('');
  }
  return `<g transform="rotate(${turn} 50 50)" fill="none">
    <path d="${bed}" stroke="#bfa57a" stroke-width="62"/><path d="${bed}" stroke="#e2cfa4" stroke-width="54"/>
    <path d="${ties}" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="${ties}" stroke="#a86f3e" stroke-width="5" stroke-linecap="round"/>
    <path d="${rails}" stroke="${INK}" stroke-width="9"/><path class="steel" d="${rails}" stroke="#eef1f8" stroke-width="3.5"/></g>`;
}
const tile = (piece) => `<svg viewBox="0 0 100 100" width="100%" height="100%">${track(piece)}</svg>`;

// Top view, nose to the right, centred on 0,0.
const LOCO = `<g stroke="${INK}" stroke-width="4" stroke-linejoin="round">
  <rect x="-30" y="-19" width="60" height="38" rx="11" fill="#ff5b4d"/>
  <rect x="-25" y="-14" width="22" height="28" rx="6" fill="#3a4b8c"/>
  <rect x="3" y="-11" width="22" height="22" rx="8" fill="#ffd25e"/>
  <circle cx="14" cy="0" r="6" fill="${INK}"/>
  <path d="M30 -10v20" stroke-width="5" stroke-linecap="round"/></g>`;

// A small grass tuft or flower for empty cells.
const TUFT = [
  (x, y) => `<path d="M${x - 7} ${y}q2-9 5-11M${x} ${y}v-13M${x + 7} ${y}q-2-9-5-11" stroke="#3f8a35" stroke-width="3.5" stroke-linecap="round" fill="none"/>`,
  (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="2.4" fill="#ffc83d"/>`,
];

// A station front with a track running out of its door; the label is HTML on top.
function station(roof) {
  return `<svg viewBox="0 0 100 100" width="100%" height="100%"><svg y="66" height="34" viewBox="0 66 100 34">${track('ns')}</svg>
    <g stroke="${INK}" stroke-width="4" stroke-linejoin="round">
      <rect x="10" y="30" width="80" height="38" rx="5" fill="#fdf8ec"/>
      <path d="M3 34Q50 0 97 34Z" fill="${roof}"/>
      <path d="M34 68V58a16 16 0 0 1 32 0V68Z" fill="#3a2f5e"/>
      <path d="M3 68H97" stroke-width="5" stroke-linecap="round"/></g></svg>`;
}

export default {
  id: 'rail', cat: 'perception', name: '기찻길 잇기', who: 'raccoon',
  // A loop of track with the train on top.
  thumb: `<svg viewBox="0 0 100 100" fill="none"><rect x="2" y="2" width="96" height="96" rx="18" fill="#7cc55a"/>
    <circle cx="50" cy="54" r="28" stroke="#bfa57a" stroke-width="28"/><circle cx="50" cy="54" r="28" stroke="#e2cfa4" stroke-width="24"/>
    <circle cx="50" cy="54" r="28" stroke="${INK}" stroke-width="24" stroke-dasharray="4 7"/><circle cx="50" cy="54" r="28" stroke="#a86f3e" stroke-width="18" stroke-dasharray="1.6 9.4" stroke-dashoffset="-1.2"/>
    <circle cx="50" cy="54" r="21" stroke="${INK}" stroke-width="5"/><circle cx="50" cy="54" r="35" stroke="${INK}" stroke-width="5"/>
    <circle cx="50" cy="54" r="21" stroke="#eef1f8" stroke-width="2"/><circle cx="50" cy="54" r="35" stroke="#eef1f8" stroke-width="2"/>
    <g transform="translate(50 26) scale(.62)">${LOCO}</g>
    <rect x="2" y="2" width="96" height="96" rx="18" stroke="${INK}" stroke-width="4"/></svg>`,
  desc: '빈 칸에 맞는 선로를 끌어 놓아 기찻길 잇기',
  line: '아래 선로를 끌어다<br>빈 칸에 놓아요', hint: '선로 끝이 이웃 칸과 이어져야 해요',
  round(r) {
    const m = make(r.level, r.rng);
    let held = null, drag = null, left = m.gaps.length;
    const tray = m.tray.map((p) => {
      const b = h('button.btn.rp', { type: 'button', html: tile(p) });
      b.dataset.piece = p;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!r.live || b.disabled) return;
        try { b.setPointerCapture(e.pointerId); } catch {}
        tray.forEach((t) => t.classList.toggle('sel', t === b));
        held = b;
        drag = { b, x: e.clientX, y: e.clientY, ghost: null };
      });
      b.addEventListener('pointermove', (e) => {
        if (drag?.b !== b || !r.live) return;
        if (!drag.ghost) {
          if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
          drag.ghost = h('div.rl-ghost', { html: tile(p), style: { width: `${cs}px`, height: `${cs}px` } });
          r.stage.append(drag.ghost);
          b.classList.add('lifted');
        }
        // The piece floats above the finger so it stays in sight.
        drag.gx = e.clientX; drag.gy = e.clientY - cs * 0.6;
        drag.ghost.style.transform = `translate(${drag.gx - cs / 2}px, ${drag.gy - cs / 2}px)`;
        const g = gapAt(drag.gx, drag.gy);
        gapEls.forEach((_, el) => el.classList.toggle('over', el === g));
      });
      const up = () => {
        if (drag?.b !== b) return;
        const { ghost, gx, gy } = drag;
        drag = null;
        if (!ghost) return; // a tap: the piece stays picked, tap a gap to put it there
        b.classList.remove('lifted');
        gapEls.forEach((_, el) => el.classList.remove('over'));
        ghost.remove();
        const g = r.live && gapAt(gx, gy);
        if (g) place(gapEls.get(g), g);
      };
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      return b;
    });
    r.pad.append(...tray);
    r.pad.classList.add('rl-pad');

    const q = h('div.q', {}, '선로를 끌어 빈 칸에!');
    r.stage.append(q);
    const W = r.stage.clientWidth, H = r.stage.clientHeight - q.offsetHeight - 12;
    const cs = Math.floor(Math.min(W / m.cols, H / (m.rows + 1), 76));
    const map = h('div.rl-map', { style: { gridTemplateColumns: `repeat(${m.cols}, ${cs}px)`, gridAutoRows: `${cs}px` } });

    for (let x = 0; x < m.cols; x++) {
      const st = x === m.start ? ['출발', '#ff5b4d'] : x === m.goal ? ['도착', '#3a6fe0'] : null;
      map.append(st ? h('div.rl-st', { html: station(st[1]) }, h('b', {}, st[0])) : h('div.rl-top'));
    }
    const at = new Map(m.path.map((c) => [`${c.x},${c.y}`, c]));
    const cells = new Map(), gapEls = new Map();
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
      const c = at.get(`${x},${y}`), gap = m.gaps.includes(c);
      const el = h(`div.rl-c${(x + y) % 2 ? '.alt' : ''}${gap ? '.gap' : ''}`);
      if (c && !gap) el.innerHTML = tile(c.piece);
      else if (!c && r.rng() < 0.45) el.innerHTML = `<svg viewBox="0 0 100 100">${pick(r.rng, TUFT)(int(r.rng, 25, 75), int(r.rng, 35, 80))}</svg>`;
      if (c) cells.set(c, el);
      if (gap) { gapEls.set(el, c); onTap(el, () => (held ? place(c, el) : nudge())); }
      map.append(el);
    }

    // The train waits in 출발역 and runs the whole line once it is finished.
    const line = [`M${m.start * 100 + 50} 50V100`];
    m.path.forEach((c, i) => {
      const prev = i ? m.path[i - 1] : { x: c.x, y: c.y - 1 }, next = m.path[i + 1] ?? { x: c.x, y: c.y - 1 };
      const cx = c.x * 100 + 50, cy = c.y * 100 + 150;
      const mid = (o) => [(cx + (o.x * 100 + 50)) / 2, (cy + (o.y * 100 + 150)) / 2];
      const [ax, ay] = mid(prev), [bx, by] = mid(next);
      if (ax === bx || ay === by) line.push(`L${bx} ${by}`);
      else { const k = 0.5523; line.push(`C${f(ax + (cx - ax) * k)} ${f(ay + (cy - ay) * k)} ${f(bx + (cx - bx) * k)} ${f(by + (cy - by) * k)} ${bx} ${by}`); }
    });
    line.push(`L${m.goal * 100 + 50} 50`);
    const NS = 'http://www.w3.org/2000/svg';
    const over = document.createElementNS(NS, 'svg');
    over.setAttribute('class', 'rl-over');
    over.setAttribute('viewBox', `0 0 ${m.cols * 100} ${(m.rows + 1) * 100}`);
    over.innerHTML = `<path d="${line.join('')}" fill="none"/><g class="rl-train"><g class="rl-chug"><g transform="scale(.85)">${LOCO}</g></g></g>`;
    map.append(over);
    r.stage.append(map);
    const rail = over.querySelector('path'), train = over.querySelector('.rl-train');
    const total = rail.getTotalLength();
    const putTrain = (s) => {
      const p = rail.getPointAtLength(s), a = rail.getPointAtLength(Math.min(total, s + 4)), b = rail.getPointAtLength(Math.max(0, s - 4));
      train.setAttribute('transform', `translate(${f(p.x)} ${f(p.y)}) rotate(${f((Math.atan2(a.y - b.y, a.x - b.x) * 180) / Math.PI)})`);
      return p;
    };
    putTrain(30);


    function gapAt(x, y) {
      let best = null, bd = cs * 0.75;
      gapEls.forEach((_, el) => {
        if (!el.classList.contains('gap')) return;
        const b = el.getBoundingClientRect(), d = Math.hypot(x - (b.left + b.width / 2), y - (b.top + b.height / 2));
        if (d < bd) { best = el; bd = d; }
      });
      return best;
    }
    function nudge() {
      r.pad.classList.remove('rl-nudge');
      void r.pad.offsetWidth;
      r.pad.classList.add('rl-nudge');
    }
    function place(c, el) {
      if (!r.live || !held || !el.classList.contains('gap')) return;
      const b = held;
      el.classList.remove('gap');
      if (b.dataset.piece !== c.piece) {
        el.innerHTML = tile(b.dataset.piece);
        el.classList.add('bad');
        b.classList.add('shake');
        return r.wrong();
      }
      el.innerHTML = tile(c.piece) + '<i class="rl-ring"></i>';
      el.classList.add('snap');
      b.disabled = true;
      b.classList.remove('sel');
      held = null;
      navigator.vibrate?.(12);
      if (--left) return r.hit(0.2);
      run();
    }
    // Ease in out of 출발역, light up each cell as the train goes over it, ease into 도착역.
    function run() {
      const ms = Math.min(1700, 500 + m.path.length * 60), from = 30, to = total - 30;
      train.classList.add('go');
      let t = 0, puff = 0;
      r.frame((dt) => {
        t = Math.min(1, t + (dt * 1000) / ms);
        const p = putTrain(from + (to - from) * t * t * (3 - 2 * t));
        const c = at.get(`${Math.floor(p.x / 100)},${Math.floor(p.y / 100) - 1}`);
        if (c) cells.get(c).classList.add('lit');
        if ((puff += dt) > 0.09) {
          puff = 0;
          const s = document.createElementNS(NS, 'circle');
          s.setAttribute('class', 'rl-puff');
          s.setAttribute('cx', f(p.x)); s.setAttribute('cy', f(p.y)); s.setAttribute('r', '9');
          over.insertBefore(s, train);
          s.addEventListener('animationend', () => s.remove());
        }
        if (t < 1) return;
        r.right();
        return false;
      });
    }
  },
};
