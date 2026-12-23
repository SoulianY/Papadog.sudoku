// 직감 · 조각 퍼즐: the target shape is shown on top; drag the pieces from the tray onto the board and
// build that shape (anywhere on the board, same way up). Tap a piece to turn it.
import { h, btn } from '../ui.js';
import { int, pick, shuffle } from '../rand.js';

const N = 5; // the shape fits in N×N, and the board is N×N
const COLORS = ['#b44be8', '#ffd23f', '#1fb8c9', '#ff7a5c', '#58c561'];
const O = '#2a1d48'; // outline (as in art.js)
const key = (x, y) => `${x},${y}`;
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export const turn = (cells) => normalize(cells.map(([x, y]) => [-y, x])); // 90° clockwise
export function normalize(cells) {
  const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
// Same cells up to a shift (no turning: the built shape must stand the way the target does).
export const same = (a, b) => a.length === b.length && normalize(a).join(';') === normalize(b).join(';');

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

// The outline of a set of grid cells as one smooth SVG path (100 units a cell, rounded corners).
export function outline(cells, r = 22) {
  const has = new Set(cells.map(([x, y]) => key(x, y)));
  const edges = new Map(); // clockwise boundary edges: start corner → end corners
  const add = (a, b, c, d) => { const k = key(a, b); if (!edges.has(k)) edges.set(k, []); edges.get(k).push([c, d]); };
  for (const [x, y] of cells) {
    if (!has.has(key(x, y - 1))) add(x, y, x + 1, y);
    if (!has.has(key(x + 1, y))) add(x + 1, y, x + 1, y + 1);
    if (!has.has(key(x, y + 1))) add(x + 1, y + 1, x, y + 1);
    if (!has.has(key(x - 1, y))) add(x, y + 1, x, y);
  }
  let d = '';
  while (edges.size) {
    const start = edges.keys().next().value;
    const loop = [];
    let at = start;
    do {
      const list = edges.get(at);
      const next = list.pop();
      if (!list.length) edges.delete(at);
      loop.push(at.split(',').map(Number));
      at = key(...next);
    } while (at !== start);
    const corners = loop.filter((p, i) => {
      const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length];
      return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]);
    });
    corners.forEach((p, i) => {
      const a = corners[(i + corners.length - 1) % corners.length], b = corners[(i + 1) % corners.length];
      const [x, y] = [p[0] * 100, p[1] * 100];
      const ix = Math.sign(p[0] - a[0]) * r, iy = Math.sign(p[1] - a[1]) * r;
      const ox = Math.sign(b[0] - p[0]) * r, oy = Math.sign(b[1] - p[1]) * r;
      d += `${i ? 'L' : 'M'}${x - ix} ${y - iy}Q${x} ${y} ${x + ox} ${y + oy}`;
    });
    d += 'Z';
  }
  return d;
}

const size = (cells) => [Math.max(...cells.map((c) => c[0])) + 1, Math.max(...cells.map((c) => c[1])) + 1];
// Faint lines between neighbouring cells, so the cells can be counted.
const seams = (cells, stroke) => {
  const has = new Set(cells.map(([x, y]) => key(x, y)));
  return cells.map(([x, y]) => (has.has(key(x + 1, y)) ? `M${x * 100 + 100} ${y * 100 + 16}v68` : '') + (has.has(key(x, y + 1)) ? `M${x * 100 + 16} ${y * 100 + 100}h68` : '')).join('')
    .replace(/.+/, (p) => `<path d="${p}" stroke="${stroke}" stroke-width="5" stroke-linecap="round"/>`);
};
// A candy-like piece: one rounded body, a soft face on each cell and a shine.
export function pieceSvg(cells, color) {
  const [w, hgt] = size(cells);
  return `<svg viewBox="0 0 ${w * 100} ${hgt * 100}" overflow="visible">
    <path class="pz-body" d="${outline(cells)}" fill="${color}" stroke="${O}" stroke-width="8" stroke-linejoin="round"/>
    ${cells.map(([x, y]) => `<rect x="${x * 100 + 14}" y="${y * 100 + 14}" width="72" height="72" rx="18" fill="#fff" opacity=".16"/>
      <path d="M${x * 100 + 24} ${y * 100 + 44}q2-18 20-20" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".6"/>`).join('')}
    ${seams(cells, 'rgba(42,29,72,.35)')}</svg>`;
}

export default {
  id: 'pieces', cat: 'intuition', name: '조각 퍼즐', who: 'raccoon',
  thumb: `<svg viewBox="0 0 100 100" stroke-linejoin="round">
    <g transform="translate(8 8) scale(.2)">${pieceSvg([[0, 0], [1, 0], [0, 1]], '#b44be8').replace(/<\/?svg[^>]*>/g, '')}</g>
    <g transform="translate(54 8) scale(.2)">${pieceSvg([[0, 0], [1, 0], [0, 1], [1, 1]], '#ffd23f').replace(/<\/?svg[^>]*>/g, '')}</g>
    <g transform="translate(8 54) scale(.2)">${pieceSvg([[0, 0], [0, 1], [1, 1], [2, 1]], '#1fb8c9').replace(/<\/?svg[^>]*>/g, '')}</g>
    <path d="M69 80a12 12 0 1 1 11 8" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M83 82l-8 6 8 6z" fill="${O}" stroke="${O}" stroke-width="3"/></svg>`,
  desc: '위의 모양대로 조각을 끌어다 돌려서 맞추기',
  line: '조각을 끌어다 놓아서<br>위의 모양을 방향까지 똑같이!', hint: '조각을 톡 하면 돌아가요',
  round(r) {
    const m = make(r.level, r.rng);
    const box = h('div.pz');
    r.stage.append(box);
    r.pad.append(btn('넘기기', () => r.wrong(), 'small'));
    const W = box.clientWidth, H = box.clientHeight;

    // Top: the target. Middle: the N×N board. Bottom third: the tray.
    const tc = Math.min(18, Math.floor(H / 27)), goalH = tc * N + 46;
    const trayH = Math.max(112, Math.round(H * 0.3));
    const cs = Math.floor(Math.min(46, (W - 24) / N, (H - goalH - trayH - 24) / N));
    const bx = Math.round((W - N * cs) / 2), by = goalH + Math.round((H - goalH - trayH - N * cs) / 2);
    const trayTop = H - trayH;

    const goal = normalize(m.shape), [sw, sh] = size(goal);
    const goalEl = h('div.pz-goal', { style: { width: `${sw * tc + 20}px`, height: `${sh * tc + 20}px`, left: `${Math.round((W - sw * tc) / 2 - 10)}px`, top: `${Math.round(18 + (N - sh) * tc / 2)}px` },
      html: `<svg viewBox="-4 -4 ${sw * 100 + 8} ${sh * 100 + 8}"><path d="${outline(goal, 16)}" fill="${O}"/>${seams(goal, 'rgba(253,248,236,.3)')}</svg>` },
    h('b', {}, '이 모양, 방향도 똑같이!'));
    box.append(goalEl);
    const slots = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) slots.push(`<rect x="${x * 100 + 8}" y="${y * 100 + 8}" width="84" height="84" rx="16"/>`);
    const board = h('div.pz-board', { style: { left: `${bx - 8}px`, top: `${by - 8}px`, width: `${N * cs + 16}px`, height: `${N * cs + 16}px` },
      html: `<svg viewBox="0 0 ${N * 100} ${N * 100}">${slots.join('')}</svg>` });
    const ghost = h('div.pz-ghost');
    box.append(board, ghost, h('div.pz-tray', { style: { top: `${trayTop}px` } }));

    const pieces = m.pieces.map((cells, i) => {
      const el = h('div.pz-piece');
      box.append(el);
      return { cells, el, color: COLORS[i % COLORS.length], at: null, x: 0, y: 0 };
    });

    // Tray: pieces in rows, as big as fits; laid out again whenever one turns.
    let ts;
    const layout = () => {
      const dim = (p) => size(p.cells).map((n) => n * ts);
      let rows;
      for (ts = cs * 0.72; ; ts *= 0.94) {
        rows = [[]];
        let used = 0;
        for (const p of pieces) {
          const f = dim(p)[0] + 16;
          if (used + f > W - 8 && rows.at(-1).length) { rows.push([]); used = 0; }
          rows.at(-1).push(p); used += f;
        }
        if (rows.reduce((n, row) => n + Math.max(...row.map((p) => dim(p)[1])) + 12, 0) <= trayH - 8 || ts < 10) break;
      }
      let ry = trayTop + (trayH - rows.reduce((n, row) => n + Math.max(...row.map((p) => dim(p)[1])) + 12, 0)) / 2;
      for (const row of rows) {
        const rh = Math.max(...row.map((p) => dim(p)[1])) + 12;
        let rx = (W - row.reduce((n, p) => n + dim(p)[0] + 16, 0)) / 2;
        for (const p of row) { const f = dim(p)[0] + 16; p.home = [rx + f / 2, ry + rh / 2]; rx += f; }
        ry += rh;
      }
    };

    const paint = (p) => { p.el.innerHTML = pieceSvg(p.cells, p.color); return p.el.firstChild; };
    const move = (p, x, y, s) => {
      const [w, hgt] = size(p.cells);
      Object.assign(p, { x, y });
      p.el.style.width = `${w * s}px`; p.el.style.height = `${hgt * s}px`;
      p.el.style.transform = `translate(${x}px, ${y}px)`;
    };
    const rest = (p) => {
      p.el.classList.toggle('pz-home', !p.at);
      if (p.at) return move(p, bx + p.at[0] * cs, by + p.at[1] * cs, cs);
      const [w, hgt] = size(p.cells);
      move(p, p.home[0] - (w * ts) / 2, p.home[1] - (hgt * ts) / 2, ts);
    };
    const taken = (except) => new Set(pieces.filter((q) => q !== except && q.at).flatMap((q) => q.cells.map(([x, y]) => key(q.at[0] + x, q.at[1] + y))));
    const fits = (p, gx, gy) => {
      const t = taken(p);
      return p.cells.every(([x, y]) => gx + x >= 0 && gx + x < N && gy + y >= 0 && gy + y < N && !t.has(key(gx + x, gy + y)));
    };
    const snap = (p) => [Math.round((p.x - bx) / cs), Math.round((p.y - by) / cs)];
    const pop = (el, frames, ms = 260) => el.animate(frames, { duration: ms, easing: 'cubic-bezier(.3, 1.6, .5, 1)' });
    const check = () => {
      if (pieces.some((p) => !p.at)) return;
      const built = pieces.flatMap((p) => p.cells.map(([x, y]) => [p.at[0] + x, p.at[1] + y]));
      if (same(built, m.shape)) {
        board.classList.add('pz-win');
        pieces.forEach((p, i) => p.el.firstChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 320, delay: i * 50, easing: 'ease-out' }));
        r.right();
      } else {
        navigator.vibrate?.(20);
        board.classList.remove('pz-bad'); void board.offsetWidth; board.classList.add('pz-bad');
        board.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 300 });
        goalEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18) rotate(-4deg)' }, { transform: 'scale(.96) rotate(3deg)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
      }
    };
    layout();
    pieces.forEach((p) => { paint(p); rest(p); });

    for (const p of pieces) {
      let drag = null;
      p.el.addEventListener('pointerdown', (e) => {
        if (!r.live || drag) return;
        e.preventDefault();
        p.el.setPointerCapture(e.pointerId);
        const rect = box.getBoundingClientRect();
        drag = { sx: e.clientX, sy: e.clientY, ox: e.clientX - rect.left - p.x, oy: e.clientY - rect.top - p.y, moved: false };
        p.el.classList.add('pz-held');
      });
      p.el.addEventListener('pointermove', (e) => {
        if (!drag) return;
        if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) {
          drag.moved = true;
          p.el.classList.add('pz-lift');
          board.classList.remove('pz-bad');
          if (!p.at) { // from the tray: grow to board size and float above the finger
            const [w, hgt] = size(p.cells);
            drag.ox = (w * cs) / 2; drag.oy = (hgt * cs) / 2 + (e.pointerType === 'touch' ? cs * 0.9 : 0);
          }
          p.at = null;
        }
        if (!drag.moved) return;
        const rect = box.getBoundingClientRect();
        move(p, e.clientX - rect.left - drag.ox, e.clientY - rect.top - drag.oy, cs);
        const [gx, gy] = snap(p);
        const ok = fits(p, gx, gy);
        ghost.classList.toggle('pz-on', ok);
        if (ok) {
          const [w, hgt] = size(p.cells);
          Object.assign(ghost.style, { width: `${w * cs}px`, height: `${hgt * cs}px`, transform: `translate(${bx + gx * cs}px, ${by + gy * cs}px)` });
          if (ghost.dataset.k !== p.cells.join(';')) { ghost.dataset.k = p.cells.join(';'); ghost.innerHTML = `<svg viewBox="0 0 ${w * 100} ${hgt * 100}"><path d="${outline(p.cells)}"/></svg>`; }
        }
      });
      const up = () => {
        if (!drag) return;
        p.el.classList.remove('pz-held', 'pz-lift');
        ghost.classList.remove('pz-on');
        if (!drag.moved) { // tap: turn it, in place if it still fits there
          p.cells = turn(p.cells);
          if (p.at && !fits(p, ...p.at)) { p.at = null; board.classList.remove('pz-bad'); }
          pop(paint(p), [{ transform: 'rotate(-90deg)' }, { transform: 'none' }], 240);
          drag = null;
          layout();
          pieces.forEach((q) => q === p || q.at || q.el.classList.contains('pz-held') || rest(q));
          rest(p);
        } else {
          const [gx, gy] = snap(p);
          p.at = fits(p, gx, gy) ? [gx, gy] : null;
          rest(p);
          if (p.at) { navigator.vibrate?.(8); pop(p.el.firstChild, [{ transform: 'scale(1.12)' }, { transform: 'none' }], 220); }
        }
        drag = null;
        check();
      };
      p.el.addEventListener('pointerup', up);
      p.el.addEventListener('pointercancel', up);
    }
  },
};
