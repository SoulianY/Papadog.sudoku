// 별 놓기 rules. The board is size×size, cells numbered row by row; `regions` gives each cell's
// coloured region (0..size-1). Solved: one star in every row, column and region, and no two stars
// touching, not even at a corner.

export const rowOf = (cell, size) => Math.floor(cell / size);
export const colOf = (cell, size) => cell % size;

// The cells around `cell` (up to 8).
export function neighbours(cell, size) {
  const r = rowOf(cell, size), c = colOf(cell, size), out = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const y = r + dr, x = c + dc;
    if ((dr || dc) && y >= 0 && y < size && x >= 0 && x < size) out.push(y * size + x);
  }
  return out;
}

// Stars breaking a rule: a second star in the same row, column or region, or two touching stars.
export function clashes(stars, { size, regions }) {
  const bad = new Set();
  const list = [...stars];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    const touch = Math.abs(rowOf(a, size) - rowOf(b, size)) <= 1 && Math.abs(colOf(a, size) - colOf(b, size)) <= 1;
    if (touch || rowOf(a, size) === rowOf(b, size) || colOf(a, size) === colOf(b, size) || regions[a] === regions[b]) {
      bad.add(a);
      bad.add(b);
    }
  }
  return bad;
}

export const solved = (stars, stage) => stars.size === stage.size && clashes(stars, stage).size === 0;

// Answers, row by row, counting up to `stop`. Returns { count, first } (first: the star cell per row).
export function solve({ size, regions }, stop = 2) {
  const cols = new Array(size).fill(false), used = new Array(size).fill(false);
  const pick = new Array(size);
  let count = 0, first = null;
  (function row(r) {
    if (count >= stop) return;
    if (r === size) {
      if (!count++) first = pick.map((c, y) => y * size + c);
      return;
    }
    for (let c = 0; c < size; c++) {
      const g = regions[r * size + c];
      if (cols[c] || used[g] || (r > 0 && Math.abs(pick[r - 1] - c) <= 1)) continue;
      cols[c] = used[g] = true;
      pick[r] = c;
      row(r + 1);
      cols[c] = used[g] = false;
    }
  })(0);
  return { count, first };
}
