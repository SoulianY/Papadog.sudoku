// The computer of 혼자하기. It looks two moves ahead (its move, then the other player's best answer)
// and scores a position by how much farther the other player is from their goal than it is from its
// own, plus a little for walls kept in hand. Walls are only tried next to the shortest way of the
// player they would slow down (where a wall can matter), so a move takes a few milliseconds.
import { apply, steps, wallFits, distances, other } from './engine.js';

const WIN = 1000;

// The shortest way from uid's piece to its goal row: the squares, nearest first.
function way(s, uid) {
  const d = distances(s.walls, s.goal[uid]);
  let [r, c] = s.pos[uid];
  const path = [[r, c]];
  while (d[r][c] > 0 && d[r][c] < Infinity && path.length < 6) {
    const next = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]
      .find(([r2, c2]) => r2 >= 0 && r2 < 9 && c2 >= 0 && c2 < 9 && d[r2][c2] === d[r][c] - 1 && Math.abs(r2 - r) + Math.abs(c2 - c) === 1);
    if (!next) break;
    [r, c] = next;
    path.push([r, c]);
  }
  return path;
}

// Moves worth trying for the player whose turn it is: every step, and walls across the other
// player's way.
function candidates(s) {
  const uid = s.turn;
  const list = steps(s, uid).map((to) => ({ kind: 'play', uid, by: uid, to }));
  if (s.left[uid] > 0) {
    const seen = new Set();
    for (const [r, c] of way(s, other(s, uid))) {
      for (let wr = r - 1; wr <= r; wr++) {
        for (let wc = c - 1; wc <= c; wc++) {
          for (const o of ['h', 'v']) {
            const key = `${wr},${wc},${o}`;
            if (seen.has(key)) continue;
            seen.add(key);
            const wall = { r: wr, c: wc, o };
            if (wallFits(s, wall, uid)) list.push({ kind: 'play', uid, by: uid, wall });
          }
        }
      }
    }
  }
  return list;
}

function score(s, uid) {
  if (s.winner === uid) return WIN;
  if (s.winner !== null) return -WIN;
  const them = other(s, uid);
  const mine = distances(s.walls, s.goal[uid])[s.pos[uid][0]][s.pos[uid][1]];
  const theirs = distances(s.walls, s.goal[them])[s.pos[them][0]][s.pos[them][1]];
  // Whose turn it is next is worth about half a step.
  return theirs - mine + (s.turn === uid ? 0.5 : -0.5) + 0.15 * (s.left[uid] - s.left[them]);
}

// The move the computer `uid` makes now: { to } or { wall }.
export function choose(s, uid = s.turn) {
  let best = null;
  let bestValue = -Infinity;
  for (const m of candidates(s)) {
    const s1 = apply(s, m);
    let value;
    if (s1.winner === uid) value = WIN;
    else {
      value = Infinity;
      for (const m2 of candidates(s1)) {
        value = Math.min(value, score(apply(s1, m2), uid));
        if (value <= bestValue) break; // cannot beat what we have
      }
    }
    // Between equals, a step beats a wall (keep walls for when they matter).
    if (value > bestValue || (value === bestValue && best?.wall && m.to)) { best = m; bestValue = value; }
  }
  return best.wall ? { wall: best.wall } : { to: best.to };
}
