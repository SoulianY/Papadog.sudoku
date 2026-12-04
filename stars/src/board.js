// SVG board: coloured regions with thick borders between them, and the player's marks.
// Tap a cell: empty → × → ★ → empty. Drag from an empty cell: × on every empty cell passed; drag
// from a ×: clears the × marks passed. Stars are never changed by a drag. Stars that break a rule
// are drawn red.
import { clashes } from './rules.js';

const NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const GAP = 4;

function el(name, attrs, parent) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent?.appendChild(node);
  return node;
}

// A five-point star centred on 0,0.
const STAR = (() => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 13 : 31;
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
    const cells = el('g', {}, this.svg);
    for (let x = 0; x < size * size; x++) {
      el('rect', { x: (x % size) * CELL, y: Math.floor(x / size) * CELL, width: CELL, height: CELL, class: `cell region${regions[x]}` }, cells);
    }
    const grid = el('g', { class: 'grid' }, this.svg);
    const walls = el('g', { class: 'walls' }, this.svg);
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      const x = r * size + c;
      if (c < size - 1) el('line', { x1: (c + 1) * CELL, y1: r * CELL, x2: (c + 1) * CELL, y2: (r + 1) * CELL }, regions[x] === regions[x + 1] ? grid : walls);
      if (r < size - 1) el('line', { x1: c * CELL, y1: (r + 1) * CELL, x2: (c + 1) * CELL, y2: (r + 1) * CELL }, regions[x] === regions[x + size] ? grid : walls);
    }
    el('rect', { x: 0, y: 0, width: span, height: span, rx: 10, class: 'frame' }, this.svg);
    this.markLayer = el('g', { class: 'marks' }, this.svg);
  }

  // marks: Map cell → 'x' | 'star'
  render(marks, solved) {
    const { size } = this.stage;
    this.marks = marks;
    const stars = new Set([...marks].filter(([, m]) => m === 'star').map(([x]) => x));
    const bad = clashes(stars, this.stage);
    this.markLayer.replaceChildren(...[...marks].map(([x, m]) => {
      const g = el('g', { transform: `translate(${(x % size) * CELL + CELL / 2} ${Math.floor(x / size) * CELL + CELL / 2})` }, null);
      if (m === 'star') el('polygon', { points: STAR, class: bad.has(x) ? 'star clash' : 'star' }, g);
      else {
        el('line', { x1: -11, y1: -11, x2: 11, y2: 11, class: 'x' }, g);
        el('line', { x1: 11, y1: -11, x2: -11, y2: 11, class: 'x' }, g);
      }
      return g;
    }));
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
    const keep = this.marks;
    this.render(next, false);
    this.marks = keep;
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
