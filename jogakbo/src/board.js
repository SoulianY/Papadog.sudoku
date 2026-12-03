// SVG board: draws the cloth, the patches and the clue badges, and turns a drag from one cell to
// another into a rectangle. Releasing where the drag started on a patch removes that patch.
import { cellsOf, spanned, patchOk, tones } from './patches.js';

const NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const GAP = 6; // a margin around the cells

function el(name, attrs, parent) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent?.appendChild(node);
  return node;
}

// Badge outline per clue shape (centered on 0,0); the number sits inside.
const BADGE = {
  S: { width: 50, height: 50 },
  W: { width: 64, height: 42 },
  T: { width: 42, height: 64 },
};

export class Board {
  // onCommit(rect) for a drawn rectangle, onErase(index) for a tap on patch `index`.
  constructor(svg, { onCommit, onErase }) {
    this.svg = svg;
    this.onCommit = onCommit;
    this.onErase = onErase;
    this.start = null;
    svg.addEventListener('pointerdown', (e) => this.down(e));
    svg.addEventListener('pointermove', (e) => this.move(e));
    svg.addEventListener('pointerup', (e) => this.up(e));
    svg.addEventListener('pointercancel', () => this.cancel());
  }

  load(stage) {
    this.stage = stage;
    const { size } = stage;
    this.tones = tones(stage.clues, size);
    const span = size * CELL;
    this.svg.replaceChildren();
    this.svg.setAttribute('viewBox', `${-GAP} ${-GAP} ${span + GAP * 2} ${span + GAP * 2}`);
    el('rect', { x: -GAP + 1, y: -GAP + 1, width: span + GAP * 2 - 2, height: span + GAP * 2 - 2, rx: 16, class: 'cloth' }, this.svg);
    const lines = el('g', { class: 'grid' }, this.svg);
    for (let i = 1; i < size; i++) {
      el('line', { x1: i * CELL, y1: 0, x2: i * CELL, y2: span }, lines);
      el('line', { x1: 0, y1: i * CELL, x2: span, y2: i * CELL }, lines);
    }
    this.patchLayer = el('g', {}, this.svg);
    this.preview = el('rect', { class: 'preview', visibility: 'hidden' }, this.svg);
    const clueLayer = el('g', { class: 'clues' }, this.svg);
    stage.clues.forEach(([cell, shape, area], k) => {
      const g = el('g', { class: 'clue', transform: `translate(${(cell % size) * CELL + CELL / 2} ${Math.floor(cell / size) * CELL + CELL / 2})` }, clueLayer);
      if (shape === 'A') el('circle', { r: 26 }, g);
      else el('rect', { x: -BADGE[shape].width / 2, y: -BADGE[shape].height / 2, ...BADGE[shape], rx: 9 }, g);
      if (area) el('text', { dy: '0.36em' }, g).textContent = area;
    });
  }

  // patches: [{ r, c, h, w }]. A patch with exactly one clue that it satisfies takes that clue's colour;
  // anything else stays grey with a dashed edge so it reads as not right yet.
  render(patches, solved) {
    const { size, clues } = this.stage;
    this.patchLayer.replaceChildren(...patches.map((p) => {
      const g = el('g', {}, null);
      const ok = patchOk(p, clues, size);
      const cells = new Set(cellsOf(p, size));
      const k = clues.findIndex(([cell]) => cells.has(cell));
      g.setAttribute('class', ok ? `patch tone${this.tones[k]}` : 'patch loose');
      el('rect', { x: p.c * CELL + 4, y: p.r * CELL + 4, width: p.w * CELL - 8, height: p.h * CELL - 8, rx: 12, class: 'fabric' }, g);
      return g;
    }));
    this.svg.classList.toggle('solved', solved);
  }

  cellAt(e) {
    const box = this.svg.getBoundingClientRect();
    const { size } = this.stage;
    const unit = box.width / (size * CELL + GAP * 2);
    const x = Math.floor(((e.clientX - box.left) / unit - GAP) / CELL);
    const y = Math.floor(((e.clientY - box.top) / unit - GAP) / CELL);
    return Math.min(size - 1, Math.max(0, y)) * size + Math.min(size - 1, Math.max(0, x));
  }

  showPreview(rect) {
    this.preview.setAttribute('x', rect.c * CELL + 4);
    this.preview.setAttribute('y', rect.r * CELL + 4);
    this.preview.setAttribute('width', rect.w * CELL - 8);
    this.preview.setAttribute('height', rect.h * CELL - 8);
    this.preview.setAttribute('rx', 12);
    this.preview.setAttribute('visibility', 'visible');
  }

  down(e) {
    if (this.svg.classList.contains('solved') || this.start !== null) return;
    this.svg.setPointerCapture(e.pointerId);
    this.start = this.cellAt(e);
    this.end = this.start;
    this.moved = false;
    this.showPreview(spanned(this.start, this.end, this.stage.size));
  }

  move(e) {
    if (this.start === null) return;
    const cell = this.cellAt(e);
    if (cell === this.end) return;
    this.end = cell;
    this.moved = true;
    this.showPreview(spanned(this.start, this.end, this.stage.size));
  }

  up(e) {
    if (this.start === null) return;
    const rect = spanned(this.start, this.cellAt(e), this.stage.size);
    const tapped = !this.moved && this.start === this.end;
    const start = this.start;
    this.cancel();
    if (tapped && this.onErase(start)) return;
    this.onCommit(rect);
  }

  cancel() {
    this.start = null;
    this.preview.setAttribute('visibility', 'hidden');
  }
}
