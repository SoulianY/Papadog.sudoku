// 조각보 rules. The board is size×size; cells are numbered row by row.
// A clue is [cell, shape, area]: shape 'S' square, 'W' wider than tall, 'T' taller than wide, 'A' any
// rectangle; area 0 means the number is hidden. A patch is a rectangle { r, c, h, w }.
// Solved: the patches cover every cell once and each holds exactly one clue that it satisfies.

export const SHAPES = { S: '정사각형', W: '가로로 긴', T: '세로로 긴', A: '아무 모양' };

export const cellsOf = ({ r, c, h, w }, size) => {
  const out = [];
  for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) out.push(y * size + x);
  return out;
};

export const shapeOf = ({ h, w }) => (h === w ? 'S' : w > h ? 'W' : 'T');

export function fits([, shape, area], rect) {
  return (shape === 'A' || shape === shapeOf(rect)) && (!area || area === rect.h * rect.w);
}

// The smallest rectangle holding both rectangles.
export function union(a, b) {
  const r = Math.min(a.r, b.r), c = Math.min(a.c, b.c);
  return { r, c, h: Math.max(a.r + a.h, b.r + b.h) - r, w: Math.max(a.c + a.w, b.c + b.w) - c };
}

const overlaps = (a, b) => a.r < b.r + b.h && b.r < a.r + a.h && a.c < b.c + b.w && b.c < a.c + a.w;

// A drag grows `base` toward `target` (which holds it) but stops at other patches: the largest
// rectangle between the two that overlaps none of `others`.
export function stretch(base, target, others) {
  let best = base;
  for (let r = target.r; r <= base.r; r++) for (let c = target.c; c <= base.c; c++) {
    for (let bottom = base.r + base.h; bottom <= target.r + target.h; bottom++) {
      for (let right = base.c + base.w; right <= target.c + target.w; right++) {
        const rect = { r, c, h: bottom - r, w: right - c };
        if (rect.h * rect.w > best.h * best.w && !others.some((o) => overlaps(o, rect))) best = rect;
      }
    }
  }
  return best;
}

// Resizing `patch` by dragging from cell `from` to cell `to` (both { r, c }): on each axis the edge
// nearer the grabbed cell follows the finger while the far edge stays (from the middle, the drag's
// direction picks the edge; no movement on an axis keeps it). Outward grows, inward shrinks; past the
// far edge the whole patch grows that way. Returns the wanted rectangle and a cell of the patch that
// stays in it.
export function resized(patch, from, to) {
  const axis = (lo, len, a, b) => {
    const hi = lo + len - 1;
    if (a === b) return [lo, hi, lo];
    const moveLo = a - lo < hi - a || (a - lo === hi - a && b < a);
    if (moveLo) return b <= hi ? [b, hi, hi] : [lo, b, lo];
    return b >= lo ? [lo, b, lo] : [b, hi, hi];
  };
  const [top, bottom, row] = axis(patch.r, patch.h, from.r, to.r);
  const [left, right, col] = axis(patch.c, patch.w, from.c, to.c);
  return { rect: { r: top, c: left, h: bottom - top + 1, w: right - left + 1 }, keep: { r: row, c: col, h: 1, w: 1 } };
}

// The clues inside one patch.
export const cluesIn = (rect, clues, size) => {
  const cells = new Set(cellsOf(rect, size));
  return clues.filter(([cell]) => cells.has(cell));
};

// A patch is right when it holds exactly one clue and satisfies it.
export function patchOk(rect, clues, size) {
  const inside = cluesIn(rect, clues, size);
  return inside.length === 1 && fits(inside[0], rect);
}

export function solved(patches, clues, size) {
  const seen = new Uint8Array(size * size);
  for (const p of patches) {
    if (!patchOk(p, clues, size)) return false;
    for (const cell of cellsOf(p, size)) seen[cell]++;
  }
  return seen.every((n) => n === 1);
}

// Every rectangle a clue could become: on the board, around its cell, no other clue inside, fits.
export function candidates(clue, clues, size) {
  const clueCells = new Set(clues.map(([cell]) => cell));
  const [cell] = clue;
  const r0 = Math.floor(cell / size), c0 = cell % size;
  const out = [];
  for (let r = 0; r <= r0; r++) for (let c = 0; c <= c0; c++) {
    for (let h = r0 - r + 1; r + h <= size; h++) for (let w = c0 - c + 1; c + w <= size; w++) {
      const rect = { r, c, h, w };
      if (!fits(clue, rect)) continue;
      const cells = cellsOf(rect, size);
      if (cells.some((x) => x !== cell && clueCells.has(x))) continue;
      out.push(cells);
    }
  }
  return out;
}

// Exact cover: always branch on the open cell with the fewest rectangles that could still cover it.
// Counts answers up to `stop` (gives `stop` if `nodeLimit` runs out) and keeps the first one found
// as the cells of each clue's patch.
function search(clues, size, stop, nodeLimit) {
  const total = size * size;
  const options = clues.map((clue) => candidates(clue, clues, size));
  const byCell = Array.from({ length: total }, () => []);
  options.forEach((list, k) => list.forEach((cells, i) => { for (const x of cells) byCell[x].push([k, i]); }));
  const covered = new Uint8Array(total);
  const used = new Int32Array(clues.length).fill(-1);
  let found = 0, nodes = 0, first = null;
  const free = ([k, i]) => used[k] === -1 && options[k][i].every((x) => !covered[x]);

  function step() {
    if (found >= stop || ++nodes > nodeLimit) return;
    let best = -1, bestCount = Infinity;
    for (let x = 0; x < total; x++) {
      if (covered[x]) continue;
      let n = 0;
      for (const o of byCell[x]) if (free(o) && ++n >= bestCount) break;
      if (n < bestCount) { best = x; bestCount = n; if (n === 0) return; }
    }
    if (best === -1) {
      if (!found++) first = Array.from(used, (i, k) => options[k][i]);
      return;
    }
    for (const o of byCell[best]) {
      if (!free(o)) continue;
      const [k, i] = o;
      used[k] = i;
      for (const x of options[k][i]) covered[x] = 1;
      step();
      for (const x of options[k][i]) covered[x] = 0;
      used[k] = -1;
    }
  }
  step();
  return { count: nodes > nodeLimit ? stop : found, first };
}

// How many ways the clues split the board, counting up to `stop`.
export const countSolutions = (clues, size, stop = 2, nodeLimit = 200000) => search(clues, size, stop, nodeLimit).count;

// The answer: the cells of each clue's patch.
export const answer = (clues, size) => search(clues, size, 1, Infinity).first;

// Fabric for each clue so that patches touching in the answer never share one: greedy colouring of
// the answer's patches, largest first. Returns a tone number (0..tones-1) per clue.
export function tones(clues, size, count = 8) {
  const patches = answer(clues, size);
  const owner = new Int32Array(size * size);
  patches.forEach((cells, k) => { for (const x of cells) owner[x] = k; });
  const touching = patches.map(() => new Set());
  for (let x = 0; x < size * size; x++) {
    if (x % size < size - 1 && owner[x] !== owner[x + 1]) { touching[owner[x]].add(owner[x + 1]); touching[owner[x + 1]].add(owner[x]); }
    if (x + size < size * size && owner[x] !== owner[x + size]) { touching[owner[x]].add(owner[x + size]); touching[owner[x + size]].add(owner[x]); }
  }
  const tone = new Int32Array(clues.length).fill(-1);
  const order = patches.map((cells, k) => k).sort((a, b) => patches[b].length - patches[a].length || a - b);
  for (const k of order) {
    const taken = new Set([...touching[k]].map((n) => tone[n]));
    // Spread colours: start from a different tone for each patch, take the first free one.
    for (let t = 0; t < count; t++) {
      const pick = (k * 3 + t) % count;
      if (!taken.has(pick)) { tone[k] = pick; break; }
    }
  }
  return Array.from(tone);
}
