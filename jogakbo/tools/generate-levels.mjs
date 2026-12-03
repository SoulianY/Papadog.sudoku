// Generates levels.json: 1000 조각보 boards, each with exactly one solution (checked by the solver).
// Run: node jogakbo/tools/generate-levels.mjs
// A random split of the board into rectangles gets one clue per rectangle with its exact shape and
// area; then clue details are hidden (number → blank, shape → any) in random order while the answer
// stays unique. Each stage gets a difficulty 1–5 (bigger board, more hidden); every 10 stages hold a
// fixed mix of difficulties in random order, and the mix shifts toward hard ones later on.
import { writeFileSync } from 'node:fs';
import { shapeOf, countSolutions } from '../src/patches.js';

const SEED = 20261203;
// Difficulty 1–5: [size, largest patch area, share of clue details hidden]
const LEVELS = { 1: [5, 6, 0.3], 2: [6, 8, 0.4], 3: [7, 9, 0.5], 4: [8, 10, 0.55], 5: [9, 12, 0.6] };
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
// 2..maxArea that fits in open cells. Null when it has to fall back to more than one 1×1 patch.
function split(size, maxArea) {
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
    if (!choices.length && ++singles > 1) return null;
    for (let y = r; y < r + rect.h; y++) for (let x = c; x < c + rect.w; x++) taken[y * size + x] = 1;
    rects.push(rect);
  }
  return rects;
}

function makeStage(size, maxArea, hideShare) {
  for (;;) {
    const rects = split(size, maxArea);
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
    return { size, clues: clues.sort((a, b) => a[0] - b[0]) };
  }
}

const stages = [];
for (const [last, mix] of PHASES) {
  while (stages.length < last) {
    for (const level of shuffle(mix.slice())) {
      const [size, maxArea, hideShare] = LEVELS[level];
      stages.push({ level, ...makeStage(size, maxArea, hideShare) });
    }
  }
  console.log(`~${last}단계`);
}
writeFileSync(new URL('../levels.json', import.meta.url), JSON.stringify(stages));
console.log(`total ${stages.length}`);
