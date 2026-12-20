// What each game contributes to the friend rankings: one number per game, higher is better,
// read from the records the games already keep in this browser.
export const GAMES = [
  { id: 'sudoku6', name: '스도쿠 6×6', unit: '판' },
  { id: 'sudokuEasy', name: '스도쿠 (쉬움)', unit: '판' },
  { id: 'sudoku', name: '스도쿠', unit: '판' },
  { id: 'blocks', name: '블록 퍼즐', unit: '점' },
  { id: 'itda', name: '잇다', unit: '단계' },
  { id: 'drop', name: '낙하', unit: '점' },
  { id: 'charye', name: '차례', unit: '단계' },
  { id: 'chulcha', name: '출차', unit: '단계' },
  { id: 'baseball', name: '숫자야구', unit: '점' },
  { id: 'lights', name: '불 끄기', unit: '단계' },
  { id: 'bridges', name: '다리 놓기', unit: '단계' },
  { id: 'pairs', name: '짝 맞추기', unit: '단계' },
  { id: 'hanoi', name: '하노이의 탑', unit: '단계' },
  { id: 'pipes', name: '파이프 잇기', unit: '단계' },
  { id: 'fit', name: '딱맞춤', unit: '점' },
  { id: 'jogakbo', name: '조각보', unit: '단계' },
  { id: 'stars', name: '별 놓기', unit: '단계' },
  { id: 'jump', name: '우주 점프', unit: '층' },
  { id: 'brain', name: '두뇌 스트레칭', unit: '°C' },
  { id: 'party', name: '빨초파 파티', unit: '점', owner: true },
];

const count = (o) => (o && typeof o === 'object' ? Object.keys(o).length : 0);
// Wins weighted by mode, e.g. { easy: 0.5, hard: 1 }: a win in the harder mode counts double.
const points = (byMode, weights) => Object.entries(weights).reduce((sum, [mode, w]) => sum + (byMode?.[mode]?.won ?? 0) * w, 0);

// read(key) returns the parsed value a game stored under that localStorage key, or null.
// classic is the set of puzzles in the 400-puzzle 스도쿠, to tell its solves from 스도쿠 (쉬움).
export function myStats(read, classic) {
  const solved = Object.keys(read('sudoku')?.solved ?? {});
  return {
    sudoku6: solved.filter((p) => p.length === 36).length,
    sudokuEasy: solved.filter((p) => p.length === 81 && !classic.has(p)).length,
    sudoku: solved.filter((p) => classic.has(p)).length,
    blocks: Number(read('blocks')?.best) || 0,
    itda: count(read('itda-progress')),
    drop: Number(read('drop-best')) || 0,
    charye: count(read('charye-best')),
    chulcha: count(read('chulcha-best')),
    baseball: points(read('baseball-stats'), { 3: 0.5, 4: 1 }),
    lights: count(read('lights-best')),
    bridges: Array.isArray(read('bridges-done')) ? read('bridges-done').length : 0,
    pairs: count(read('pairs-records')),
    hanoi: count(read('hanoi-best')),
    pipes: count(read('pipes-best')),
    fit: points(read('fit-stats'), { easy: 0.5, hard: 1 }),
    jogakbo: count(read('jogakbo-best')),
    stars: count(read('stars-best')),
    jump: Number(read('jump-best')) || 0,
    brain: Number(read('brain-best')?.temp) || 0,
    party: Number(read('party-best')?.score) || 0,
  };
}

// Players ordered by one game's number, best first; equal numbers share a rank (1, 1, 3).
export function ranking(players, gameId) {
  const rows = players
    .map((p) => ({ ...p, value: Number(p.stats?.[gameId]) || 0 }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, 'ko'));
  rows.forEach((row, i) => { row.rank = i > 0 && row.value === rows[i - 1].value ? rows[i - 1].rank : i + 1; });
  return rows;
}
