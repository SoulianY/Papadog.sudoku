// Generates levels.json: 1400 조각보 boards, each with exactly one solution (checked by the solver).
// Run: node jogakbo/tools/generate-levels.mjs
// A random split of the board into rectangles gets one clue per rectangle with its exact shape and
// area; then clue details are hidden (number → blank, shape → any) in random order while the answer
// stays unique. Each stage gets a difficulty 1–7 (bigger board, more hidden):
// - 1–5: every 10 of the 1000 base stages hold a fixed mix in random order, shifting toward hard ones.
// - 6–7: 500 harder stages put between base stages after 100, sparse at first and denser toward the
//   end; 6 needs a long chain of plain deductions, 7 cannot be finished by plain deductions alone.
// Stages 1–100 are kept as they were; from 101 on there are no one-cell patches.
import { writeFileSync } from 'node:fs';
import { shapeOf, countSolutions } from '../src/patches.js';
import { logicRounds } from './logic.mjs';

const SEED = 20261203;
// Difficulty: [size, largest patch area, share of clue details hidden, hard enough?]
const LEVELS = {
  1: [5, 6, 0.3], 2: [6, 8, 0.4], 3: [7, 9, 0.5], 4: [8, 10, 0.55], 5: [9, 12, 0.6],
  6: [9, 12, 0.8, (clues) => logicRounds(clues, 9) >= 9],
  7: [10, 14, 0.8, (clues) => logicRounds(clues, 10) === 0],
};
const KEPT = 100; // stages generated as before (one 1×1 patch allowed)
const HARD = 500;
// [last stage, difficulties of each 10 stages]
const PHASES = [
  [300, [1, 1, 1, 1, 1, 2, 2, 2, 3, 3]],
  [700, [1, 1, 1, 2, 2, 2, 3, 3, 4, 4]],
  [1000, [3, 3, 4, 4, 4, 5, 5, 5, 5, 5]],
];

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(SEED);
const randInt = (n) => Math.floor(rng() * n);
const shuffle = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) { const j = randInt(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
};

// Rectangles covering the board: at each open cell (row by row) start a random rectangle of area
// 2..maxArea that fits in open cells. Null when it has to fall back to more than `singlesAllowed`
// 1×1 patches.
function split(size, maxArea, singlesAllowed) {
  const taken = new Uint8Array(size * size);
  const rects = [];
  let singles = 0;
  for (let cell = 0; cell < size * size; cell++) {
    if (taken[cell]) continue;
    const r = Math.floor(cell / size), c = cell % size;
    const fitsOpen = (h, w) => {
      if (r + h > size || c + w > size) return false;
      for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (taken[y * size + x]) return false;
      return true;
    };
    const choices = [];
    for (let h = 1; h <= size; h++) for (let w = 1; w <= size; w++) {
      if (h * w >= 2 && h * w <= maxArea && fitsOpen(h, w)) choices.push({ r, c, h, w });
    }
    const rect = choices.length ? choices[randInt(choices.length)] : { r, c, h: 1, w: 1 };
    if (!choices.length && ++singles > singlesAllowed) return null;
    for (let y = r; y < r + rect.h; y++) for (let x = c; x < c + rect.w; x++) taken[y * size + x] = 1;
    rects.push(rect);
  }
  return rects;
}

// singlesAllowed: how many 1×1 patches may appear; hard(clues): whether the finished clues are hard enough.
function makeStage(size, maxArea, hideShare, singlesAllowed = 1, hard = () => true) {
  for (;;) {
    const rects = split(size, maxArea, singlesAllowed);
    if (!rects) continue;
    const clues = rects.map((rect) => [(rect.r + randInt(rect.h)) * size + rect.c + randInt(rect.w), shapeOf(rect), rect.h * rect.w]);
    if (countSolutions(clues, size) !== 1) continue;
    // Hide details one at a time (0 = the number, 1 = the shape) while the answer stays unique.
    const details = shuffle(clues.flatMap((_, k) => [[k, 0], [k, 1]]));
    const goal = Math.round(details.length * hideShare);
    let hidden = 0;
    for (const [k, part] of details) {
      if (hidden >= goal) break;
      const trial = clues.map((clue) => clue.slice());
      if (part === 0) trial[k][2] = 0; else trial[k][1] = 'A';
      if (countSolutions(trial, size) === 1) { clues.splice(0, clues.length, ...trial); hidden++; }
    }
    clues.sort((a, b) => a[0] - b[0]);
    if (hard(clues)) return { size, clues };
  }
}

const stage = (level, singles) => {
  const [size, maxArea, hideShare, hard] = LEVELS[level];
  return { level, ...makeStage(size, maxArea, hideShare, singles, hard) };
};

// The 1000 base stages, 10 at a time in their mix (drawn in the same order as before, so stages
// 1–100 come out unchanged). After base stage j (t = 0..1 across 101–1000), hard stages so far
// = HARD·t²: the gaps shrink toward the end. Level 7 gets likelier as t grows.
const BASE = PHASES.at(-1)[0];
const stages = [];
let j = 0, hardSoFar = 0;
for (const [last, mix] of PHASES) {
  for (; j < last; ) {
    for (const level of shuffle(mix.slice())) {
      j++;
      stages.push(stage(level, j <= KEPT ? 1 : 0));
      if (j <= KEPT) continue;
      const t = (j - KEPT) / (BASE - KEPT);
      for (; hardSoFar < Math.floor(HARD * t * t); hardSoFar++) stages.push(stage(rng() < t ? 7 : 6, 0));
    }
  }
  console.log(`base ${last} → ${stages.length}단계`);
}
writeFileSync(new URL('../levels.json', import.meta.url), JSON.stringify(stages));
console.log(`total ${stages.length}`);
