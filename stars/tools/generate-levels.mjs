// Generates levels.json: 1000 별 놓기 boards, each with exactly one answer that plain reasoning
// reaches without guessing (graded by tools/logic.mjs).
// Run: node stars/tools/generate-levels.mjs   (fixed seed; 10×10 boards make it take a few minutes)
// Difficulty 1–7 = board size and how many further deductions the board needs. Placed like 조각보:
// - 700 base stages (1–5), every 10 hold a fixed mix in random order, shifting toward hard ones.
// - 300 harder stages (6–7) put between base stages after 100: hard so far = 300·t² (t = 0→1 over
//   base stages 101–700), so they start sparse and get denser; 7 gets likelier as t grows.
import { writeFileSync } from 'node:fs';
import { makeBoard } from './make.mjs';
import { grade } from './logic.mjs';

const SEED = 20261204;
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(SEED);
const shuffle = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
};

// Difficulty: [size, fewest, most further deductions]
const LEVELS = { 1: [5, 0, 0], 2: [6, 0, 0], 3: [7, 0, 1], 4: [8, 1, 2], 5: [9, 1, 3], 6: [9, 4, Infinity], 7: [10, 4, Infinity] };
// [last base stage, difficulties of each 10]
const PHASES = [
  [210, [1, 1, 1, 1, 1, 2, 2, 2, 3, 3]],
  [490, [1, 1, 1, 2, 2, 2, 3, 3, 4, 4]],
  [700, [3, 3, 4, 4, 4, 5, 5, 5, 5, 5]],
];
const EASY = 100; // no harder stages before this
const HARD = 300;

const seen = new Set();
function stage(level) {
  const [size, low, high] = LEVELS[level];
  for (;;) {
    const { regions } = makeBoard(size, rng);
    const g = grade({ size, regions });
    if (!g || g.further < low || g.further > high || seen.has(regions)) continue;
    seen.add(regions);
    return { level, size, regions };
  }
}

const BASE = PHASES.at(-1)[0];
const stages = [];
let j = 0, hardSoFar = 0;
for (const [last, mix] of PHASES) {
  for (; j < last; ) {
    for (const level of shuffle(mix.slice())) {
      j++;
      stages.push(stage(level));
      if (j <= EASY) continue;
      const t = (j - EASY) / (BASE - EASY);
      for (; hardSoFar < Math.floor(HARD * t * t); hardSoFar++) stages.push(stage(rng() < t ? 7 : 6));
    }
    console.log(`base ${j} → ${stages.length}단계`);
  }
}
writeFileSync(new URL('../levels.json', import.meta.url), JSON.stringify(stages));
console.log(`total ${stages.length}`);
