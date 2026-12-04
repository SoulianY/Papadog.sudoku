import { candidates } from '../src/patches.js';
// Human-style solving with only forced moves: drop rectangles that overlap a placed patch; place a
// clue's patch when one rectangle is left; when only one clue can reach an open cell, keep that
// clue's rectangles that cover it; a cell that every rectangle of a clue covers is that clue's.
// Returns the number of rounds when it finishes, or 0 when it gets stuck.
export function logicRounds(clues, size) {
  let opts = clues.map((c) => candidates(c, clues, size).map((cells) => new Set(cells)));
  const owner = new Int32Array(size * size).fill(-1);
  const placed = new Array(clues.length).fill(false);
  for (let round = 1; round < 200; round++) {
    let changed = false;
    opts = opts.map((list, k) => placed[k] ? list : list.filter((s) => [...s].every((x) => owner[x] === -1 || owner[x] === k)));
    // cells a clue surely takes (in all its rectangles) are claimed: others can't use them
    opts.forEach((list, k) => {
      if (placed[k] || !list.length) return;
      for (const x of list[0]) if (owner[x] === -1 && list.every((s) => s.has(x))) { owner[x] = k; changed = true; }
    });
    opts.forEach((list, k) => {
      if (placed[k] || list.length !== 1) return;
      placed[k] = true; changed = true;
      for (const x of list[0]) owner[x] = k;
    });
    for (let x = 0; x < size * size; x++) {
      if (owner[x] !== -1) continue;
      const who = [];
      opts.forEach((list, k) => { if (!placed[k] && list.some((s) => s.has(x))) who.push(k); });
      if (who.length === 1) {
        const k = who[0];
        const before = opts[k].length;
        opts[k] = opts[k].filter((s) => s.has(x));
        if (opts[k].length < before) changed = true;
      }
    }
    if (placed.every(Boolean)) return round;
    if (!changed) return 0;
  }
  return 0;
}
