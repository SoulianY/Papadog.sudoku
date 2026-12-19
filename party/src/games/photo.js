// [P1] 단체 사진: three friends smile one after another (beat s); shoot when all three smile.
// BEST inside the window, GOOD just around it, anything else FAIL. 5 films, keep 4 (GDD §4.2).
import { at, core } from './common.js';
import { between, pick, shuffle, timetable } from '../rand.js';

export const T = 15;
const L = [0.4, 0.36, 0.32, 0.28, 0.25];
const M = [0.1, 0.09, 0.08, 0.07, 0.06];
const S = [0.4, 0.35, 0.3, 0.3, 0.25];
const N = [5, 5, 6, 6, 6];
const DECOYS = [0, 0, 1, 2, 3];
export const FILMS = 5;
export const GOAL = 4;
export const COOL = 0.6;
export const IDLE = ['blink', 'yawn', 'look', 'tongue'];

export function make(level, r) {
  const l = at(L, level), m = at(M, level), s = at(S, level), n = at(N, level), nd = at(DECOYS, level);
  const plain = l + m + 2 * s + 0.3;
  const withDecoy = l + m + 0.3 + 0.3 + (2 * s + 0.4) + 0.3 + 2 * s;
  const decoyGaps = new Set(shuffle(r, Array.from({ length: n - 1 }, (_, i) => i)).slice(0, nd));
  const gaps = Array.from({ length: n - 1 }, (_, i) => (decoyGaps.has(i) ? withDecoy : plain));
  const W = timetable(r, n, 1.2 + 2 * s, T - 0.3 - l, gaps);
  const windows = W.map((w) => ({ w, order: shuffle(r, [0, 1, 2]) }));
  const decoys = [...decoyGaps].sort((a, b) => a - b).map((i) => ({
    d: between(r, W[i] + l + m + 0.6 + 2 * s, W[i + 1] - 2 * s - 0.7),
    order: shuffle(r, [0, 1, 2]),
  }));
  // Idle poses: each friend changes pose every 0.7–1.5 s, never the same twice in a row.
  const idle = [0, 1, 2].map(() => {
    const segs = [];
    let t = -between(r, 0, 1), prev = null;
    while (t < T + 2) {
      const kind = pick(r, IDLE.filter((k) => k !== prev));
      segs.push({ t, kind });
      prev = kind;
      t += between(r, 0.7, 1.5);
    }
    return segs;
  });
  return { T, level, l, m, s, windows, decoys, idle, goal: GOAL };
}

// Pose of friend f at time t: 'smile', 'turn' (half way between), 'doze' (decoy only) or an idle kind.
export function pose(p, f, t) {
  const { l, m, s } = p;
  for (const { w, order } of p.windows) {
    const k = order.indexOf(f);
    const on = w - (2 - k) * s;
    if (t >= on - m && t <= w + l + m) return t < on || t > w + l ? 'turn' : 'smile';
  }
  for (const { d, order } of p.decoys) {
    const k = order.indexOf(f);
    if (k === 2) { if (t >= d - 2 * s - 0.3 && t <= d + 0.4) return 'doze'; }
    else {
      const on = d - (2 - k) * s;
      if (t >= on - m && t <= d + 0.4 + m) return t < on || t > d + 0.4 ? 'turn' : 'smile';
    }
  }
  const segs = p.idle[f];
  let kind = segs[0].kind;
  for (const sg of segs) { if (sg.t <= t) kind = sg.kind; else break; }
  return kind;
}

export function judgeShot(p, t) {
  for (const { w } of p.windows) {
    if (t >= w && t <= w + p.l) return 'best';
    if ((t >= w - p.m && t < w) || (t > w + p.l && t <= w + p.l + p.m)) return 'good';
  }
  return 'fail';
}

export function create(p) {
  const g = core({ p, films: FILMS, shots: [], cool: -1, endAt: null, score: 0, errs: [] });
  g.press = (b, t) => {
    if (b !== 1 || t > T || g.films === 0 || t < g.cool) return;
    g.films--;
    g.cool = t + COOL;
    const k = judgeShot(p, t);
    const faces = [0, 1, 2].map((f) => pose(p, f, t));
    g.shots.push({ t, k, faces });
    if (k === 'best') g.score += 150;
    if (k === 'good') g.score += 75;
    const near = p.windows.reduce((a, x) => (Math.abs(x.w - t) < Math.abs(a.w - t) ? x : a));
    g.errs.push(t - near.w);
    g.emit(k, { t, faces });
    if (g.films === 0) g.endAt = t + COOL;
  };
  g.advance = () => {};
  g.over = (t) => t >= T || (g.endAt != null && t >= g.endAt);
  g.count = () => g.shots.filter((x) => x.k !== 'fail').length;
  g.result = () => ({ score: g.score, pass: g.count() >= GOAL, count: g.count(), goal: GOAL });
  return g;
}
