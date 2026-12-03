// SVG board: draws the cloth, the patches and the clue badges, and turns touches into patches.
// One stroke makes one patch: the rectangle around every cell it passed over. A stroke that starts on
// a patch grows that patch. Either way it stops at other patches instead of covering them. A tap on
// open cloth makes a one-cell patch; a quick double tap on a patch removes it.
import { cellsOf, patchOk, tones, union, stretch } from './patches.js';

const NS = 'http://www.w3.org/2000/svg';
const CELL = 100;
const GAP = 6; // a margin around the cells
const DOUBLE_TAP = 350; // ms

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
  // onCommit(rect, patch) for a drawn rectangle (replacing `patch` when the stroke grew it),
  // onErase(patch) for a double tap on a patch.
  constructor(svg, { onCommit, onErase }) {
    this.svg = svg;
    this.onCommit = onCommit;
    this.onErase = onErase;
    this.stroke = null;
    this.lastTap = { patch: null, at: 0 };
    this.patches = [];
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
    this.patches = patches;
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
    return { r: Math.min(size - 1, Math.max(0, y)), c: Math.min(size - 1, Math.max(0, x)), h: 1, w: 1 };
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
    if (this.svg.classList.contains('solved') || this.stroke) return;
    this.svg.setPointerCapture(e.pointerId);
    const cell = this.cellAt(e);
    const { size } = this.stage;
    const at = cell.r * size + cell.c;
    const patch = this.patches.find((p) => cellsOf(p, size).includes(at)) ?? null;
    const base = patch ?? cell;
    this.stroke = { patch, base, cell, swept: base, rect: base, moved: false };
    this.showPreview(base);
  }

  move(e) {
    const stroke = this.stroke;
    if (!stroke) return;
    const cell = this.cellAt(e);
    if (cell.r === stroke.cell.r && cell.c === stroke.cell.c) return;
    stroke.cell = cell;
    stroke.moved = true;
    stroke.swept = union(stroke.swept, cell);
    stroke.rect = stretch(stroke.base, stroke.swept, this.patches.filter((p) => p !== stroke.patch));
    this.showPreview(stroke.rect);
  }

  up(e) {
    const stroke = this.stroke;
    if (!stroke) return;
    this.cancel();
    if (!stroke.moved) {
      if (!stroke.patch) { this.onCommit(stroke.rect, null); return; }
      const now = e.timeStamp;
      const second = this.lastTap.patch === stroke.patch && now - this.lastTap.at < DOUBLE_TAP;
      this.lastTap = second ? { patch: null, at: 0 } : { patch: stroke.patch, at: now };
      if (second) this.onErase(stroke.patch);
      return;
    }
    if (stroke.rect !== stroke.base) this.onCommit(stroke.rect, stroke.patch);
  }

  cancel() {
    this.stroke = null;
    this.preview.setAttribute('visibility', 'hidden');
  }
}
