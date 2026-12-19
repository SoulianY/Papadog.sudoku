import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, myStats, ranking } from '../src/records.js';

const nine = (d) => String(d).repeat(81);
test('my stats come from each game\'s own records', () => {
  const store = {
    sudoku: { solved: { ['1'.repeat(36)]: 50, [nine(2)]: 300, [nine(3)]: 200, [nine(4)]: 100 } },
    blocks: { best: 1520, state: null },
    'itda-progress': { 0: 9000, 3: 12000 },
    'drop-best': 8400,
    'charye-best': { 1: 2000 },
    'baseball-stats': { 3: { played: 5, won: 3, best: 4 }, 4: { played: 2, won: 1 } },
    'bridges-done': [0, 1, 2],
    'fit-stats': { easy: { won: 4, lost: 1, totalMs: 1 }, hard: { won: 2, lost: 5, totalMs: 1 } },
    'jogakbo-best': { 1: 30000, 2: 41000 },
    'stars-best': { 1: 20000, 2: 25000, 3: 31000 },
    'jump-best': 57,
    'brain-best': { games: { mole: 420 }, temp: 38.4, today: null },
    'party-best': { score: 12400, stages: 9, at: '2026-12-19' },
  };
  const stats = myStats((k) => store[k] ?? null, new Set([nine(2)]));
  assert.deepEqual(stats, {
    sudoku6: 1, sudokuEasy: 2, sudoku: 1, blocks: 1520, itda: 2, drop: 8400, charye: 1, chulcha: 0,
    baseball: 2.5, lights: 0, bridges: 3, pairs: 0, hanoi: 0, pipes: 0, fit: 4, jogakbo: 2, stars: 3, jump: 57, brain: 38.4, party: 12400,
  });
  assert.deepEqual(Object.keys(stats).sort(), GAMES.map((g) => g.id).sort());
});

test('nothing played yet gives zeros, not errors', () => {
  const stats = myStats(() => null, new Set());
  assert.ok(Object.values(stats).every((v) => v === 0));
});

test('ranking puts the best first and shares ranks on ties', () => {
  const rows = ranking([
    { uid: 'a', name: '가', stats: { fit: 3 } },
    { uid: 'b', name: '나', stats: { fit: 7 } },
    { uid: 'c', name: '다', stats: { fit: 3 } },
    { uid: 'd', name: '라', stats: {} },
  ], 'fit');
  assert.deepEqual(rows.map((r) => [r.uid, r.value, r.rank]), [['b', 7, 1], ['a', 3, 2], ['c', 3, 2], ['d', 0, 4]]);
});

test('random names fit the 12-letter name limit', async () => {
  const { randomName } = await import('../src/store.js');
  for (let i = 0; i < 500; i++) {
    const name = randomName();
    assert.ok(name.length >= 1 && name.length <= 12, name);
  }
});
