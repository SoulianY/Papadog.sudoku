// [P6] 마음 시계: a stopwatch starts at 0.00 and hides; press once when the target time is reached.
// Three tries; no stage clock T (GDD §4.7).
import { at, core } from './common.js';
import { pick } from '../rand.js';

const HIDE = [2.0, 1.8, 1.5, 1.2, 1.0];
const TOL = [0.26, 0.24, 0.22, 0.19, 0.16];
export const TRIES = 3;
export const GOAL = 600;
const SHOW = 0.8;
const REVEAL = 1.0;
export const LATE = 3;

const range = (lo, hi, step) => Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => +(lo + i * step).toFixed(2));
const TARGETS = [[3, 4, 5], range(3, 6, 0.5), range(4, 7, 0.1), range(5, 8, 0.01), range(6, 9.99, 0.01)];
const DIGITS = [0, 1, 1, 2, 2];

export const points = (err, target, tol) => Math.round(400 * Math.max(0, 1 - Math.abs(err) / (target * tol)));
export const label = (pts) => (pts >= 360 ? 'perfect' : pts >= 240 ? 'good' : pts >= 120 ? 'close' : 'far');

export function make(level, r) {
  const targets = Array.from({ length: 12 }, () => pick(r, at(TARGETS, level)));
  return { T: null, level, hide: at(HIDE, level), tol: at(TOL, level), targets, digits: at(DIGITS, level), goal: GOAL };
}

export function create(p) {
  const g = core({ p, tries: [], next: 1, phase: 'show', from: 0, target: p.targets[0], start: null, total: 0, done: false });
  // Voided tries (paused while hidden) also take a new target; the drawn list repeats rather than running out.
  const newTry = (t) => {
    g.phase = 'show';
    g.from = t;
    g.target = p.targets[g.next++ % p.targets.length];
    g.start = null;
  };
  const finish = (t, err, timeout) => {
    const pts = timeout ? 0 : points(err, g.target, p.tol);
    g.tries.push({ target: g.target, err, pts, timeout });
    g.total += pts;
    g.phase = 'reveal';
    g.from = t;
    g.emit(timeout ? 'timeout' : label(pts), { t, pts });
  };
  g.accepting = () => g.phase === 'run';
  g.press = (b, t) => {
    if (g.phase !== 'run') return;
    finish(t, t - g.start - g.target, false);
  };
  g.advance = (now) => {
    for (let guard = 0; guard < 6; guard++) {
      if (g.phase === 'show' && now >= g.from + SHOW) {
        g.phase = 'run';
        g.start = g.from + SHOW;
        g.emit('go', { t: g.start });
      } else if (g.phase === 'run' && now >= g.start + g.target + LATE) {
        finish(g.start + g.target + LATE, null, true);
      } else if (g.phase === 'reveal' && now >= g.from + REVEAL) {
        if (g.tries.length >= TRIES) { g.done = true; break; }
        newTry(g.from + REVEAL);
      } else break;
    }
  };
  // Paused while the digits were hidden: that try does not count; start again with a new target.
  g.voidTry = (t) => {
    if (g.phase === 'run' && t - g.start >= p.hide) newTry(t);
  };
  g.over = () => g.done;
  g.result = () => ({ score: g.total, pass: g.total >= GOAL, count: g.total, goal: GOAL });
  return g;
}
