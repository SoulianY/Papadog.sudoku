// 직감 · 조각 퍼즐: drag the pieces into the dark shape so they fill it exactly; tap a piece to turn it.
import { h, btn } from '../ui.js';
import { int, pick, shuffle } from '../rand.js';

const N = 5; // the shape fits in N×N
const COLORS = ['#b44be8', '#ffd23f', '#1fb8c9', '#ff7a5c', '#58c561'];
const key = (x, y) => `${x},${y}`;
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export const turn = (cells) => normalize(cells.map(([x, y]) => [-y, x])); // 90° clockwise
export function normalize(cells) {
  const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

// A connected shape of `size` cells cut into `parts` pieces of at least 2 cells.
export function make(level, rng) {
  const size = Math.min(14, 5 + level), parts = Math.min(5, 2 + Math.floor(level / 3));
  for (;;) {
    const shape = new Set([key(2, 2)]);
    while (shape.size < size) {
      const [x, y] = pick(rng, [...shape]).split(',').map(Number);
      const [dx, dy] = pick(rng, NB);
      if (x + dx >= 0 && x + dx < N && y + dy >= 0 && y + dy < N) shape.add(key(x + dx, y + dy));
    }
    const owner = new Map();
    shuffle(rng, [...shape]).slice(0, parts).forEach((c, i) => owner.set(c, i));
    let grew = true;
    while (owner.size < shape.size && grew) {
      grew = false;
      for (const c of shuffle(rng, [...owner.keys()])) {
        const [x, y] = c.split(',').map(Number);
        const free = NB.map(([dx, dy]) => key(x + dx, y + dy)).filter((k) => shape.has(k) && !owner.has(k));
        if (free.length) { owner.set(pick(rng, free), owner.get(c)); grew = true; }
      }
    }
    const pieces = Array.from({ length: parts }, (_, i) => [...owner].filter(([, o]) => o === i).map(([c]) => c.split(',').map(Number)));
    if (pieces.some((p) => p.length < 2)) continue;
    let given = pieces.map((p) => { let c = normalize(p); for (let t = int(rng, 0, 3); t > 0; t--) c = turn(c); return c; });
    given = shuffle(rng, given);
    return { shape: [...shape].map((c) => c.split(',').map(Number)), pieces: given };
  }
}

export default {
  id: 'pieces', cat: 'intuition', name: '조각 퍼즐', who: 'raccoon',
  thumb: '<svg viewBox="0 0 7 7" shape-rendering="crispEdges"><g stroke="#1a1030" stroke-width=".3"><path d="M1 1h3v1h-2v1h-1z" fill="#b44be8"/><path d="M4 2h2v2h-2z" fill="#ffd23f"/><path d="M1 4h2v1h1v1h-3z" fill="#1fb8c9"/></g></svg>',
  desc: '조각을 끌어다 돌려서 빈 모양을 꽉 채우기',
  line: '조각을 끌어서 빈 모양을<br>딱 맞게 채워!', hint: '조각을 톡 하면 돌아가요',
  round(r) {
    const m = make(r.level, r.rng);
    const box = h('div.pz');
    r.stage.append(h('div.q', {}, '끌어서 채우고, 톡 해서 돌려!'), box);
    r.pad.append(btn('넘기기', () => r.wrong(), 'small'));
    const W = box.clientWidth, H = box.clientHeight;
    const cs = Math.floor(Math.min(40, W / 8, H / 10));
    const shape = new Set(m.shape.map(([x, y]) => key(x, y)));
    const minX = Math.min(...m.shape.map((c) => c[0])), maxX = Math.max(...m.shape.map((c) => c[0]));
    const minY = Math.min(...m.shape.map((c) => c[1])), maxY = Math.max(...m.shape.map((c) => c[1]));
    const bx = Math.round((W - (maxX - minX + 1) * cs) / 2) - minX * cs, by = 8 - minY * cs;
    for (const [x, y] of m.shape) box.append(h('div.slot', { style: { left: `${bx + x * cs}px`, top: `${by + y * cs}px`, width: `${cs}px`, height: `${cs}px` } }));
    const trayTop = by + (maxY + 1) * cs + 20;
    box.append(h('div.tray-line', { style: { top: `${trayTop - 10}px` } }));

    const pieces = m.pieces.map((cells, i) => {
      const el = h('div.piece');
      box.append(el);
      return { cells, el, color: COLORS[i % COLORS.length], at: null, home: null };
    });
    // Tray homes: left to right, wrapping.
    let tx = 8, ty = trayTop, rowH = 0;
    for (const p of pieces) {
      const w = (Math.max(...p.cells.map((c) => c[0])) + 1) * cs, hgt = (Math.max(...p.cells.map((c) => c[1])) + 1) * cs;
      const fit = Math.max(w, hgt); // room to turn
      if (tx + fit > W) { tx = 8; ty += rowH + 10; rowH = 0; }
      p.home = [tx, ty];
      tx += fit + 12; rowH = Math.max(rowH, fit);
    }
    const draw = (p, x, y) => {
      p.el.replaceChildren(...p.cells.map(([cx, cy]) => h('i', { style: { left: `${cx * cs}px`, top: `${cy * cs}px`, width: `${cs}px`, height: `${cs}px`, background: p.color } })));
      p.el.style.transform = `translate(${x}px, ${y}px)`;
      p.x = x; p.y = y;
    };
    const used = (except) => new Set(pieces.filter((q) => q !== except && q.at).flatMap((q) => q.cells.map(([x, y]) => key(q.at[0] + x, q.at[1] + y))));
    const fits = (p, gx, gy) => { const u = used(p); return p.cells.every(([x, y]) => shape.has(key(gx + x, gy + y)) && !u.has(key(gx + x, gy + y))); };
    const place = (p) => (p.at ? draw(p, bx + p.at[0] * cs, by + p.at[1] * cs) : draw(p, ...p.home));
    pieces.forEach(place);

    for (const p of pieces) {
      let drag = null;
      p.el.addEventListener('pointerdown', (e) => {
        if (!r.live) return;
        e.preventDefault();
        p.el.setPointerCapture(e.pointerId);
        drag = { sx: e.clientX, sy: e.clientY, x: p.x, y: p.y, moved: false };
        p.el.classList.add('lift');
      });
      p.el.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
        if (Math.hypot(dx, dy) > 6) drag.moved = true;
        if (drag.moved) { p.el.style.transform = `translate(${drag.x + dx}px, ${drag.y + dy}px)`; p.x = drag.x + dx; p.y = drag.y + dy; }
      });
      const up = () => {
        if (!drag) return;
        p.el.classList.remove('lift');
        if (!drag.moved) { // tap: turn it, in place if it still fits there
          p.cells = turn(p.cells);
          if (p.at && !fits(p, ...p.at)) p.at = null;
        } else {
          const gx = Math.round((p.x - bx) / cs), gy = Math.round((p.y - by) / cs);
          p.at = fits(p, gx, gy) ? [gx, gy] : null;
        }
        drag = null;
        place(p);
        if (used(null).size === shape.size) r.right();
      };
      p.el.addEventListener('pointerup', up);
      p.el.addEventListener('pointercancel', up);
    }
  },
};
