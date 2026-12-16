// 길막기 rules (Quoridor, Gigamic 2016 rulebook), as a pure function of (seed, seats, set of moves) —
// the same on every device.
//
// A 9×9 board. Two players, each with a piece starting in the middle of their own edge. A draw (the
// game's seed) decides who goes first: the first player (order[0]) starts at the bottom row (8, 4) going for the top row 0, the second at (0, 4) going for
// row 8. The first to reach the far row wins. On a turn, either move the piece one square up, down,
// left or right (not through a wall; onto the other piece is not allowed: jump over it instead, or,
// if a wall or the edge is behind it, step to its left or right), or put down one wall.
// Each player has 10 walls. A wall is two squares long and lies in the groove between squares,
// across (h) or along (v), anchored at the groove crossing (r, c), r and c in 0..7: an h wall at (r, c)
// lies between rows r and r+1 over columns c and c+1; a v wall between columns c and c+1 over rows r
// and r+1. Walls may not overlap or cross, and may not cut either player off from their goal row:
// every player must keep at least one way out to it (other pieces do not count as blocking it).
//
// A move is { id, parent, kind, uid, by, to?: [r, c], wall?: { r, c, o: 'h' | 'v' } }: kind 'play' is
// the player's own move (a step `to` or a `wall`); kind 'auto' (time ran out) steps the piece one
// square along its shortest way to the goal, the same square on every device.
import { resolve as settle } from '../../online/chain.js';

export const VER = 2;
export const N = 9;
export const WALLS = 10;

const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]]; // up, down, left, right

// seats: the players in the room's order; the seed's low bit draws who goes first.
export function start(seed, seats) {
  const order = seed & 1 ? [seats[1], seats[0]] : [seats[0], seats[1]];
  return {
    order,
    pos: { [order[0]]: [8, 4], [order[1]]: [0, 4] },
    goal: { [order[0]]: 0, [order[1]]: 8 },
    walls: [], // { r, c, o, by }
    left: { [order[0]]: WALLS, [order[1]]: WALLS },
    turn: order[0],
    winner: null,
    moves: 0,
    last: null, // the last move made: { uid, kind, to?, wall? }
    away: {},
  };
}

export const other = (s, uid) => (s.order[0] === uid ? s.order[1] : s.order[0]);
const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N;

// Is the step from (r, c) by (dr, dc) blocked by a wall (or the edge)?
export function blocked(walls, r, c, dr, dc) {
  const r2 = r + dr;
  const c2 = c + dc;
  if (!inside(r2, c2)) return true;
  if (dr) {
    const gr = Math.min(r, r2); // the groove between rows gr and gr+1
    return walls.some((w) => w.o === 'h' && w.r === gr && (w.c === c || w.c === c - 1));
  }
  const gc = Math.min(c, c2);
  return walls.some((w) => w.o === 'v' && w.c === gc && (w.r === r || w.r === r - 1));
}

// Squares the player whose turn it is may move to.
export function steps(s, uid = s.turn) {
  const [r, c] = s.pos[uid];
  const [or, oc] = s.pos[other(s, uid)];
  const out = [];
  for (const [dr, dc] of DIRS) {
    if (blocked(s.walls, r, c, dr, dc)) continue;
    const r1 = r + dr;
    const c1 = c + dc;
    if (r1 !== or || c1 !== oc) { out.push([r1, c1]); continue; }
    // The other piece is there: jump over it, or past it to the side.
    if (!blocked(s.walls, r1, c1, dr, dc)) { out.push([r1 + dr, c1 + dc]); continue; }
    for (const [sr, sc] of dr ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]) {
      if (!blocked(s.walls, r1, c1, sr, sc)) out.push([r1 + sr, c1 + sc]);
    }
  }
  return out;
}

// Distance from every square to the goal row of uid (walls only; pieces do not block), Infinity if cut off.
export function distances(walls, goalRow) {
  const d = Array.from({ length: N }, () => Array(N).fill(Infinity));
  const queue = [];
  for (let c = 0; c < N; c++) { d[goalRow][c] = 0; queue.push([goalRow, c]); }
  for (let i = 0; i < queue.length; i++) {
    const [r, c] = queue[i];
    for (const [dr, dc] of DIRS) {
      if (blocked(walls, r, c, dr, dc)) continue;
      const r2 = r + dr;
      const c2 = c + dc;
      if (d[r2][c2] === Infinity) { d[r2][c2] = d[r][c] + 1; queue.push([r2, c2]); }
    }
  }
  return d;
}
export const distance = (s, uid, walls = s.walls) => {
  const [r, c] = s.pos[uid];
  return distances(walls, s.goal[uid])[r][c];
};

// Why uid may not put down this wall now (not counting whose turn it is): 'none' (no walls left),
// 'overlap' (off the board, on or across another wall), or the uid it would shut in; '' if it fits.
export function wallTrouble(s, w, uid = s.turn) {
  if (!(s.left[uid] > 0)) return 'none';
  if (!(w.o === 'h' || w.o === 'v') || !Number.isInteger(w.r) || !Number.isInteger(w.c)) return 'overlap';
  if (w.r < 0 || w.r > N - 2 || w.c < 0 || w.c > N - 2) return 'overlap';
  for (const x of s.walls) {
    if (x.r === w.r && x.c === w.c) return 'overlap'; // same place, or crossing
    if (x.o === w.o && w.o === 'h' && x.r === w.r && Math.abs(x.c - w.c) === 1) return 'overlap';
    if (x.o === w.o && w.o === 'v' && x.c === w.c && Math.abs(x.r - w.r) === 1) return 'overlap';
  }
  const walls = [...s.walls, w];
  return s.order.find((u) => distance(s, u, walls) === Infinity) ?? '';
}
export const wallFits = (s, w, uid = s.turn) => wallTrouble(s, w, uid) === '';

// The square an auto move steps to: one nearer the goal along the shortest way (the first such in
// up, down, left, right order, then jumps).
export function autoStep(s, uid = s.turn) {
  const d = distances(s.walls, s.goal[uid]);
  const options = steps(s, uid);
  let best = options[0];
  for (const p of options) if (d[p[0]][p[1]] < d[best[0]][best[1]]) best = p;
  return best;
}

export function legal(s, m) {
  if (s.winner !== null || s.turn !== m.uid || typeof m.by !== 'string') return false;
  if (m.kind === 'auto') return true;
  if (m.kind !== 'play' || m.by !== m.uid) return false;
  if (m.wall) return wallFits(s, m.wall, m.uid);
  return Array.isArray(m.to) && steps(s, m.uid).some(([r, c]) => r === m.to[0] && c === m.to[1]);
}

// The game after one more (legal) move; s is left as it was.
export function apply(s0, m) {
  const s = structuredClone(s0);
  const uid = m.uid;
  if (m.kind === 'play' && m.wall) {
    const { r, c, o } = m.wall;
    s.walls.push({ r, c, o, by: uid });
    s.left[uid]--;
    s.last = { uid, kind: m.kind, wall: { r, c, o } };
  } else {
    const to = m.kind === 'auto' ? autoStep(s, uid) : m.to;
    s.pos[uid] = [to[0], to[1]];
    s.last = { uid, kind: m.kind, to: [to[0], to[1]] };
    if (to[0] === s.goal[uid]) s.winner = uid;
  }
  s.away[uid] = m.kind === 'auto' && m.by !== uid;
  s.moves++;
  s.turn = s.winner === null ? other(s, uid) : null;
  return s;
}

// The game from all moves received so far, in any order (online/chain.js). Returns { state, chain, tip }.
export const resolve = (seed, seats, moves) => settle(start(seed, seats), moves, { legal, apply });
