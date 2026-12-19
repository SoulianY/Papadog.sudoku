// [P5] 과일 바구니: three lanes; press a lane as its fruit reaches the basket line.
// A press with no fruit near locks that lane for 0.8 s (GDD §4.6).
import { GOOD, at, core, grade } from './common.js';
import { shuffle, timetable } from '../rand.js';

export const T = 15;
const FALL = [1.6, 1.45, 1.3, 1.15, 1.0];
const BEATS = [14, 15, 16, 17, 18];
const DOUBLE = [0, 0.1, 0.15, 0.2, 0.25];
const GOAL = [9, 12, 15, 17, 19];
const PTS = [[67, 34], [50, 25], [40, 20], [35, 18], [32, 16]];
export const LOCK = 0.8;
const SAME_LANE = 0.3;

export function make(level, r) {
  const fall = at(FALL, level);
  const beats = timetable(r, at(BEATS, level), fall + 0.3, T - 0.3, 0.2);
  const lastIn = [-9, -9, -9];
  const fruits = [];
  for (const t of beats) {
    const want = r() < at(DOUBLE, level) ? 2 : 1;
    const lanes = shuffle(r, [0, 1, 2]).filter((l) => t - lastIn[l] >= SAME_LANE).slice(0, want);
    for (const lane of lanes) {
      lastIn[lane] = t;
      fruits.push({ t, lane, double: lanes.length === 2 });
    }
  }
  return { T, level, fall, fruits, goal: at(GOAL, level), pts: at(PTS, level) };
}

export function create(p) {
  const g = core({ p, caught: 0, score: 0, lockUntil: [-1, -1, -1], judged: p.fruits.map(() => null), errs: [] });
  g.press = (b, t) => {
    if (t > T) return;
    if (t < g.lockUntil[b]) return g.emit('blocked', { b, t });
    let best = -1;
    p.fruits.forEach((f, i) => {
      if (f.lane !== b || g.judged[i] || Math.abs(f.t - t) > GOOD) return;
      if (best < 0 || Math.abs(f.t - t) < Math.abs(p.fruits[best].t - t)) best = i;
    });
    if (best < 0) {
      g.lockUntil[b] = t + LOCK;
      return g.emit('lock', { b, t });
    }
    const k = grade(t - p.fruits[best].t);
    g.judged[best] = k;
    g.caught++;
    g.score += k === 'perfect' ? p.pts[0] : p.pts[1];
    g.errs.push(t - p.fruits[best].t);
    g.emit(k, { b, t, i: best });
  };
  g.advance = (t) => {
    p.fruits.forEach((f, i) => {
      if (!g.judged[i] && t > f.t + GOOD) {
        g.judged[i] = 'miss';
        g.emit('miss', { b: f.lane, t: f.t + GOOD, i });
      }
    });
  };
  g.over = (t) => t >= T;
  g.result = () => ({ score: g.score, pass: g.caught >= p.goal, count: g.caught, goal: p.goal });
  return g;
}
