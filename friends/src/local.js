// My stats from the games' own records in this browser.
import { myStats } from './records.js';

let classic = null;

// The 400-puzzle 스도쿠 set, to tell its solves apart from 스도쿠 (쉬움) (both are 9×9).
async function classicPuzzles() {
  if (!classic) {
    const { LEVELS } = await import('../../sudoku/puzzles.js');
    classic = new Set(LEVELS.flatMap((l) => l.puzzles.map(([p]) => p)));
  }
  return classic;
}

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export const localStats = async () => myStats(read, await classicPuzzles());
