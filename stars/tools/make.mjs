// Board making for 별 놓기, shared by the level generator. `rng` is a 0..1 random source.
// 1. An answer: one star per row and column, no two touching (random backtracking).
// 2. Regions grown from the stars: repeatedly a random region takes a random open cell next to it.
// 3. While the board has more than one answer, move a random border cell (never a star) to a
//    neighbouring region when its old region stays connected and the answer count does not go up.
import { solve, rowOf, colOf } from '../src/rules.js';

export function makeBoard(size, rng) {
  const randInt = (n) => Math.floor(rng() * n);
  const shuffled = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = randInt(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  const side = (cell) => {
    const r = rowOf(cell, size), c = colOf(cell, size), out = [];
    if (r > 0) out.push(cell - size); if (r < size - 1) out.push(cell + size);
    if (c > 0) out.push(cell - 1); if (c < size - 1) out.push(cell + 1);
    return out;
  };

  for (;;) {
    // 1. the answer
    const pick = [];
    const usedCol = new Array(size).fill(false);
    const place = (r) => {
      if (r === size) return true;
      for (const c of shuffled([...Array(size).keys()])) {
        if (usedCol[c] || (r > 0 && Math.abs(pick[r - 1] - c) <= 1)) continue;
        usedCol[c] = true; pick[r] = c;
        if (place(r + 1)) return true;
        usedCol[c] = false;
      }
      return false;
    };
    if (!place(0)) continue;
    const stars = pick.map((c, r) => r * size + c);

    // 2. regions
    const region = new Int8Array(size * size).fill(-1);
    stars.forEach((cell, g) => { region[cell] = g; });
    let left = size * size - size;
    while (left) {
      const g = randInt(size);
      const edge = [];
      for (let x = 0; x < size * size; x++) if (region[x] === g) for (const y of side(x)) if (region[y] === -1) edge.push(y);
      if (!edge.length) continue;
      region[edge[randInt(edge.length)]] = g;
      left--;
    }

    // 3. reshape until one answer
    const text = () => Array.from(region).join('');
    const connected = (g) => {
      const cells = []; for (let x = 0; x < size * size; x++) if (region[x] === g) cells.push(x);
      const seen = new Set([cells[0]]), stack = [cells[0]];
      while (stack.length) for (const y of side(stack.pop())) if (region[y] === g && !seen.has(y)) { seen.add(y); stack.push(y); }
      return seen.size === cells.length;
    };
    const isStar = new Set(stars);
    let count = solve({ size, regions: text() }, 50).count;
    for (let step = 0; count > 1 && step < 4000; step++) {
      const cell = randInt(size * size);
      if (isStar.has(cell)) continue;
      const others = side(cell).map((y) => region[y]).filter((g) => g !== region[cell]);
      if (!others.length) continue;
      const from = region[cell], to = others[randInt(others.length)];
      region[cell] = to;
      const next = connected(from) ? solve({ size, regions: text() }, 50).count : Infinity;
      if (next <= count) count = next; else region[cell] = from;
    }
    if (count === 1) return { size, regions: text(), stars };
  }
}
