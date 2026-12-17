// The computer of 혼자하기, in three levels. It searches the moves ahead with alpha-beta (negamax) on
// its own compact copy of the board (walls as two 8×8 byte grids, moves made and taken back in place),
// and scores a position by how much farther the other player is from their goal than it is from its
// own, plus something for walls kept in hand. Only walls that make the other player's shortest way
// longer are tried (a wall that does not is a wasted wall), the best first.
//   쉬움 (easy): one move ahead, picks at random among the nearly best, and often does not think of walls.
//   보통 (normal): two moves ahead (its move, the other player's best answer).
//   어려움 (hard): deepens one move at a time (up to six) while its time lasts.
import { other } from './engine.js';

export const LEVELS = [
  { id: 'easy', name: '쉬움', note: '이제 막 배우는 중이라면' },
  { id: 'normal', name: '보통', note: '내 수에 맞받아쳐요' },
  { id: 'hard', name: '어려움', note: '여러 수 앞을 내다봐요' },
];

const N = 9;
const WIN = 1000;
const FAR = 127; // no way to the goal
const WALL_WORTH = 1; // a wall kept in hand, in squares
const HARD_MS = 800;
const MAX_DEPTH = 6;

// ---------- the board ----------
function board(s, uid) {
  const them = other(s, uid);
  const b = {
    h: new Uint8Array(64), v: new Uint8Array(64), // wall anchors, r * 8 + c
    pos: [s.pos[uid][0] * N + s.pos[uid][1], s.pos[them][0] * N + s.pos[them][1]],
    goal: [s.goal[uid], s.goal[them]],
    left: [s.left[uid], s.left[them]],
    turn: s.turn === uid ? 0 : 1, // 0: the computer
  };
  for (const w of s.walls) b[w.o][w.r * 8 + w.c] = 1;
  return b;
}

// Is a step from square q in direction d (0 up, 1 down, 2 left, 3 right) blocked?
const across = (b, r, c) => (c < 8 && b.h[r * 8 + c]) || (c > 0 && b.h[r * 8 + c - 1]); // groove below row r at column c
const along = (b, r, c) => (r < 8 && b.v[r * 8 + c]) || (r > 0 && b.v[(r - 1) * 8 + c]); // groove right of column c at row r
function blocked(b, q, d) {
  const r = (q / N) | 0;
  const c = q % N;
  if (d === 0) return r === 0 || across(b, r - 1, c);
  if (d === 1) return r === 8 || across(b, r, c);
  if (d === 2) return c === 0 || along(b, r, c - 1);
  return c === 8 || along(b, r, c);
}
const STEP = [-N, N, -1, 1];

// Steps from every square to row `goal` (FAR if cut off), into `dist`.
const queue = new Int16Array(N * N);
function bfs(b, goal, dist) {
  dist.fill(FAR);
  let n = 0;
  for (let c = 0; c < N; c++) { dist[goal * N + c] = 0; queue[n++] = goal * N + c; }
  for (let i = 0; i < n; i++) {
    const q = queue[i];
    for (let d = 0; d < 4; d++) {
      if (blocked(b, q, d)) continue;
      const q2 = q + STEP[d];
      if (dist[q2] === FAR) { dist[q2] = dist[q] + 1; queue[n++] = q2; }
    }
  }
}
const distOf = (b, p, dist) => { bfs(b, b.goal[p], dist); return dist[b.pos[p]]; };

// Squares player p may step to (as engine.js steps()).
function steps(b, p) {
  const q = b.pos[p];
  const o = b.pos[1 - p];
  const out = [];
  for (let d = 0; d < 4; d++) {
    if (blocked(b, q, d)) continue;
    const q1 = q + STEP[d];
    if (q1 !== o) { out.push(q1); continue; }
    if (!blocked(b, q1, d)) { out.push(q1 + STEP[d]); continue; }
    for (const sd of d < 2 ? [2, 3] : [0, 1]) if (!blocked(b, q1, sd)) out.push(q1 + STEP[sd]);
  }
  return out;
}

// Can a wall go at anchor i (r * 8 + c) without overlapping or crossing another?
function free(b, i, o) {
  if (b.h[i] || b.v[i]) return false;
  const c = i % 8;
  const r = (i / 8) | 0;
  if (o === 'h') return !(c > 0 && b.h[i - 1]) && !(c < 7 && b.h[i + 1]);
  return !(r > 0 && b.v[i - 8]) && !(r < 7 && b.v[i + 8]);
}

// The wall anchors that would block the step from q in direction d.
function blockers(q, d) {
  const r = (q / N) | 0;
  const c = q % N;
  const out = [];
  if (d < 2) {
    const gr = d === 0 ? r - 1 : r;
    for (const ac of [c - 1, c]) if (ac >= 0 && ac < 8) out.push(['h', gr * 8 + ac]);
  } else {
    const gc = d === 2 ? c - 1 : c;
    for (const ar of [r - 1, r]) if (ar >= 0 && ar < 8) out.push(['v', ar * 8 + gc]);
  }
  return out;
}

// ---------- moves ----------
// A move: { q } (step to square q) or { o, i } (wall), with `gain` for ordering.
const dMe = new Uint8Array(N * N);
const dThem = new Uint8Array(N * N);
const dTry = new Uint8Array(N * N);

function moves(b, withWalls = true) {
  const p = b.turn;
  bfs(b, b.goal[p], dMe);
  const list = steps(b, p).map((q) => ({ q, gain: dMe[b.pos[p]] - dMe[q] }));
  if (withWalls && b.left[p] > 0) {
    bfs(b, b.goal[1 - p], dThem);
    const before = dThem[b.pos[1 - p]];
    // Along the other player's shortest way, every step can be blocked.
    const seen = new Set();
    let q = b.pos[1 - p];
    while (dThem[q] > 0) {
      let d = 0;
      while (blocked(b, q, d) || dThem[q + STEP[d]] !== dThem[q] - 1) d++;
      for (const [o, i] of blockers(q, d)) {
        const key = o + i;
        if (seen.has(key) || !free(b, i, o)) continue;
        seen.add(key);
        b[o][i] = 1;
        const after = distOf(b, 1 - p, dTry);
        const ok = after < FAR && after > before && distOf(b, p, dTry) < FAR;
        b[o][i] = 0;
        if (ok) list.push({ o, i, gain: after - before });
      }
      q += STEP[d];
    }
  }
  return list.sort((x, y) => y.gain - x.gain);
}

// Make a move; returns what undo() needs.
function make(b, m) {
  const p = b.turn;
  b.turn = 1 - p;
  if (m.o) { b[m.o][m.i] = 1; b.left[p]--; return null; }
  const from = b.pos[p];
  b.pos[p] = m.q;
  return from;
}
function undo(b, m, from) {
  const p = 1 - b.turn;
  b.turn = p;
  if (m.o) { b[m.o][m.i] = 0; b.left[p]++; } else b.pos[p] = from;
}
const won = (b, p) => ((b.pos[p] / N) | 0) === b.goal[p];

// ---------- search ----------
// The position for the player to move.
function score(b) {
  const p = b.turn;
  const mine = distOf(b, p, dTry);
  const theirs = distOf(b, 1 - p, dTry);
  return theirs - mine + 0.5 + WALL_WORTH * (b.left[p] - b.left[1 - p]);
}

function negamax(b, depth, alpha, beta, ply, stop) {
  if (depth === 0 || stop()) return score(b);
  let best = -Infinity;
  for (const m of moves(b)) {
    const from = make(b, m);
    const v = won(b, 1 - b.turn) ? WIN - ply : -negamax(b, depth - 1, -beta, -alpha, ply + 1, stop);
    undo(b, m, from);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

// The root: every move's value at this depth (exact for the best and for moves as good, bounds
// for the rest).
const TIE = 0.01;
function rootSearch(b, list, depth, stop) {
  let alpha = -Infinity;
  const out = [];
  for (const m of list) {
    const from = make(b, m);
    const v = won(b, 1 - b.turn) ? WIN : -negamax(b, depth - 1, -Infinity, -(alpha - TIE), 1, stop);
    undo(b, m, from);
    out.push({ m, v });
    if (v > alpha) alpha = v;
  }
  return out;
}
// Of the moves worth the most, the one that came first in `list` (the most progress), so a player
// far ahead keeps going instead of stepping back and forth.
const bestOf = (scored) => {
  const top = Math.max(...scored.map((x) => x.v));
  return scored.find((x) => x.v >= top - TIE / 2);
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// The move the computer `uid` makes now at `level`: { to } or { wall }.
export function choose(s, uid = s.turn, level = 'normal') {
  const b = board(s, uid);
  let best;
  if (level === 'easy') {
    // Thinks of walls one turn in three; one move in four is any move within a square of the best.
    const scored = rootSearch(b, moves(b, Math.random() < 1 / 3), 1, () => false);
    const top = bestOf(scored);
    best = Math.random() < 1 / 4 ? pick(scored.filter((x) => x.v >= top.v - 1)).m : top.m;
  } else if (level === 'normal') {
    best = bestOf(rootSearch(b, moves(b), 2, () => false)).m;
  } else {
    // Deepen while there is time; a search cut short is thrown away. The best so far goes first.
    const end = Date.now() + HARD_MS;
    let stopped = false;
    const stop = () => (stopped ||= Date.now() > end);
    const list = moves(b);
    best = list[0];
    for (let depth = 1; depth <= MAX_DEPTH && !stopped; depth++) {
      const scored = rootSearch(b, list, depth, stop);
      if (stopped) break;
      const top = bestOf(scored);
      best = top.m;
      if (top.v >= WIN - MAX_DEPTH) break; // a sure win
    }
  }
  if (best.o) return { wall: { r: (best.i / 8) | 0, c: best.i % 8, o: best.o } };
  return { to: [(best.q / N) | 0, best.q % N] };
}
