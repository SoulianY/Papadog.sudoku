// SVG board: regions in flat, clear colours with a thin dark line round every cell and heavy ink walls
// between regions, and the player's marks. Regions that touch get colours far apart on the hue-ordered palette.
// Tap a cell: empty → × → ★ → empty. Drag from an empty cell: × on every empty cell passed; drag
// from a ×: clears the × marks passed. Stars are never changed by a drag. Stars that break a rule
// are drawn as hollow red stars, so they read without colour too.
import { clashes } from './rules.js';

const NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const GAP = 6;

function el(name, attrs, parent) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent?.appendChild(node);
  return node;
}

// Ten colours in hue order (a ring: the last sits next to the first).
const PALETTE = ['#ff8f70', '#ffc857', '#c5e063', '#86d39b', '#5fd0c5', '#7cc0fa', '#9aa6f5', '#c39df2', '#f59ad0', '#cfc1ae'];

// Colour per region: n slots spread evenly round the palette; greedy, biggest region first, each region
// takes the unused slot farthest from the slots its neighbours already have.
function colours(size, regions) {
  const n = size;
  const touching = Array.from({ length: n }, () => new Set());
  for (let x = 0; x < size * size; x++) {
    const a = Number(regions[x]);
    if (x % size < size - 1 && regions[x + 1] !== regions[x]) { touching[a].add(Number(regions[x + 1])); touching[Number(regions[x + 1])].add(a); }
    if (x + size < size * size && regions[x + size] !== regions[x]) { touching[a].add(Number(regions[x + size])); touching[Number(regions[x + size])].add(a); }
  }
  const area = Array(n).fill(0);
  for (const g of regions) area[Number(g)]++;
  const step = (i, j) => { const d = Math.abs(i - j) % n; return Math.min(d, n - d); };
  const pick = Array(n).fill(-1), free = new Set([...Array(n).keys()]);
  for (const g of [...Array(n).keys()].sort((a, b) => area[b] - area[a] || a - b)) {
    let best = -1, bestGap = -1;
    for (const i of free) {
      const near = [...touching[g]].filter((h) => pick[h] !== -1).map((h) => step(i, pick[h]));
      const gap = near.length ? Math.min(...near) : n;
      if (gap > bestGap) { best = i; bestGap = gap; }
    }
    pick[g] = best;
    free.delete(best);
  }
  return pick.map((i) => PALETTE[Math.floor((i * PALETTE.length) / n)]);
}

// A five-point star centred on 0,0.
export const STAR = (() => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 14 : 33;
    pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r + 2).toFixed(1)}`);
  }
  return pts.join(' ');
})();

export class Board {
  // onChange(cells, mark): set each cell to mark ('' | 'x' | 'star') as one move.
  constructor(svg, { onChange }) {
    this.svg = svg;
    this.onChange = onChange;
    this.stroke = null;
    svg.addEventListener('pointerdown', (e) => this.down(e));
    svg.addEventListener('pointermove', (e) => this.move(e));
    svg.addEventListener('pointerup', () => this.up());
    svg.addEventListener('pointercancel', () => this.up());
  }

  load(stage) {
    this.stage = stage;
    const { size, regions } = stage;
    const span = size * CELL;
    this.svg.replaceChildren();
    this.svg.setAttribute('viewBox', `${-GAP} ${-GAP} ${span + GAP * 2} ${span + GAP * 2}`);
    const colour = colours(size, regions);
    const cells = el('g', {}, this.svg);
    for (let x = 0; x < size * size; x++) {
      el('rect', { x: (x % size) * CELL, y: Math.floor(x / size) * CELL, width: CELL, height: CELL, class: 'cell', fill: colour[regions[x]] }, cells);
    }
    const grid = el('g', { class: 'grid' }, this.svg);
    const walls = el('g', { class: 'walls' }, this.svg);
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      const x = r * size + c;
      if (c < size - 1) el('line', { x1: (c + 1) * CELL, y1: r * CELL, x2: (c + 1) * CELL, y2: (r + 1) * CELL }, regions[x] === regions[x + 1] ? grid : walls);
      if (r < size - 1) el('line', { x1: c * CELL, y1: (r + 1) * CELL, x2: (c + 1) * CELL, y2: (r + 1) * CELL }, regions[x] === regions[x + size] ? grid : walls);
    }
    el('rect', { x: 0, y: 0, width: span, height: span, rx: 6, class: 'frame' }, this.svg);
    this.markLayer = el('g', { class: 'marks' }, this.svg);
    this.shown = new Set();
  }

  // marks: Map cell → 'x' | 'star'. A star that was not on the board before pops in; when solved,
  // the stars light up one after another, top row first.
  render(marks, solved) {
    const { size } = this.stage;
    this.marks = marks;
    const stars = new Set([...marks].filter(([, m]) => m === 'star').map(([x]) => x));
    const bad = clashes(stars, this.stage);
    const order = [...stars].sort((a, b) => a - b);
    this.markLayer.replaceChildren(...[...marks].map(([x, m]) => {
      const g = el('g', { transform: `translate(${(x % size) * CELL + CELL / 2} ${Math.floor(x / size) * CELL + CELL / 2})` }, null);
      if (m === 'star') {
        const cls = ['star', bad.has(x) && 'clash', !this.shown.has(x) && 'new'].filter(Boolean).join(' ');
        el('polygon', { points: STAR, class: cls, style: solved ? `--i: ${order.indexOf(x)}` : '' }, g);
      }
      else {
        el('line', { x1: -10, y1: -10, x2: 10, y2: 10, class: 'x' }, g);
        el('line', { x1: 10, y1: -10, x2: -10, y2: 10, class: 'x' }, g);
      }
      return g;
    }));
    this.shown = stars;
    this.svg.classList.toggle('solved', solved);
  }

  cellAt(e) {
    const box = this.svg.getBoundingClientRect();
    const { size } = this.stage;
    const unit = box.width / (size * CELL + GAP * 2);
    const c = Math.floor(((e.clientX - box.left) / unit - GAP) / CELL);
    const r = Math.floor(((e.clientY - box.top) / unit - GAP) / CELL);
    return r >= 0 && r < size && c >= 0 && c < size ? r * size + c : -1;
  }

  down(e) {
    if (this.svg.classList.contains('solved') || this.stroke) return;
    const cell = this.cellAt(e);
    if (cell === -1) return;
    this.svg.setPointerCapture(e.pointerId);
    const from = this.marks.get(cell) ?? '';
    // A drag paints × (from an empty cell) or clears × (from a ×); a tap cycles the cell.
    this.stroke = { start: cell, from, paint: from === '' ? 'x' : from === 'x' ? '' : null, cells: new Set([cell]) };
  }

  move(e) {
    const stroke = this.stroke;
    if (!stroke || stroke.paint === null) return;
    const cell = this.cellAt(e);
    if (cell === -1 || stroke.cells.has(cell)) return;
    stroke.cells.add(cell);
    // Show the paint as it goes: cells whose mark matches what the drag started on.
    const changed = [...stroke.cells].filter((x) => (this.marks.get(x) ?? '') === stroke.from);
    this.preview(changed, stroke.paint);
  }

  preview(cells, paint) {
    const next = new Map(this.marks);
    for (const x of cells) { if (paint) next.set(x, paint); else next.delete(x); }
    const keep = this.marks, shown = this.shown;
    this.render(next, false);
    this.marks = keep;
    this.shown = shown;
  }

  up() {
    const stroke = this.stroke;
    if (!stroke) return;
    this.stroke = null;
    if (stroke.cells.size === 1) {
      const next = { '': 'x', x: 'star', star: '' }[stroke.from];
      this.onChange([stroke.start], next);
      return;
    }
    const cells = [...stroke.cells].filter((x) => (this.marks.get(x) ?? '') === stroke.from);
    this.onChange(cells, stroke.paint);
  }
}
