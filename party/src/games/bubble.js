// [P3] 비눗방울 짝: red+blue together (within 80 ms) as a bubble crosses the clap line.
// Empty clap or a bee → 0.5 s stiff and −1; one hand only → stiff, no −1 (GDD §4.4).
import { GOOD, PAIR, at, core, grade } from './common.js';
import { between, shuffle, timetable } from '../rand.js';

export const T = 15;
const FALL = [1.8, 1.6, 1.4, 1.2, 1.0];
const BUBBLES = [10, 12, 12, 12, 13];
const BEES = [0, 0, 1, 2, 3];
const HESITATE = [0, 0, 0, 0.15, 0.25];
const GOAL = [6, 8, 9, 10, 11];
const PTS = [[100, 50], [75, 38], [67, 34], [60, 30], [55, 28]];
export const STIFF = 0.5;
export const STOP = 0.35;

export function make(level, r) {
  const fall = at(FALL, level);
  const nb = at(BUBBLES, level), ne = at(BEES, level);
  const times = timetable(r, nb + ne, fall + 0.65, T - 0.3, 0.6);
  const bees = new Set(shuffle(r, times.map((_, i) => i)).slice(0, ne));
  const bubbleIdx = times.map((_, i) => i).filter((i) => !bees.has(i));
  const hes = new Set(shuffle(r, bubbleIdx).slice(0, Math.round(at(HESITATE, level) * nb)));
  const items = times.map((t, i) => ({ t, bee: bees.has(i), stop: hes.has(i) ? between(r, 0.3, 0.6) : null }));
  return { T, level, fall, items, goal: at(GOAL, level), pts: at(PTS, level) };
}

// How far an item has come from the top (0) to the clap line (1) at time `now`.
export function progress(p, it, now) {
  const start = it.t - p.fall - (it.stop != null ? STOP : 0);
  const d = now - start;
  if (it.stop == null || d < it.stop * p.fall) return d / p.fall;
  if (d < it.stop * p.fall + STOP) return it.stop;
  return (d - STOP) / p.fall;
}

export function create(p) {
  const g = core({ p, popped: 0, score: 0, pending: null, stiffUntil: -1, judged: p.items.map(() => null), errs: [], diffs: [], one: 0 });
  const nearest = (tc) => {
    let best = -1;
    p.items.forEach((it, i) => {
      if (g.judged[i] || Math.abs(it.t - tc) > GOOD) return;
      if (best < 0 || Math.abs(it.t - tc) < Math.abs(p.items[best].t - tc)) best = i;
    });
    return best;
  };
  const stiff = (t, why) => {
    g.stiffUntil = t + STIFF;
    g.emit('stiff', { t, why });
  };
  const clap = (tc, t) => {
    g.emit('clap', { t });
    const i = nearest(tc);
    if (i < 0) {
      g.popped = Math.max(0, g.popped - 1);
      g.emit('empty', { t });
      return stiff(t, 'empty');
    }
    if (p.items[i].bee) {
      g.judged[i] = 'stung';
      g.popped = Math.max(0, g.popped - 1);
      g.emit('stung', { t, i });
      return stiff(t, 'bee');
    }
    const k = grade(tc - p.items[i].t);
    g.judged[i] = k;
    g.popped++;
    g.score += k === 'perfect' ? p.pts[0] : p.pts[1];
    g.errs.push(tc - p.items[i].t);
    g.emit(k, { t, i });
  };
  g.press = (b, t) => {
    if (b === 1) return;
    if (t < g.stiffUntil) return g.emit('blocked', { b, t });
    if (g.pending) {
      if (b === g.pending.b) return;
      g.diffs.push(t - g.pending.t);
      const tc = (g.pending.t + t) / 2;
      g.pending = null;
      return clap(tc, t);
    }
    if (t > T) return;
    g.pending = { b, t };
    g.emit('paw', { b, t });
  };
  g.advance = (now) => {
    const pd = g.pending;
    if (pd && now > pd.t + PAIR) {
      g.pending = null;
      const sure = pd.t + PAIR;
      if (sure <= T) {
        g.one++;
        const i = nearest(pd.t);
        if (i >= 0 && !p.items[i].bee) {
          g.judged[i] = 'knocked';
          g.emit('knocked', { t: sure, i });
        }
        stiff(sure, 'one');
      }
    }
    p.items.forEach((it, i) => {
      if (!g.judged[i] && now > it.t + GOOD && !(g.pending && g.pending.t <= it.t + GOOD)) {
        g.judged[i] = it.bee ? 'gone' : 'miss';
        if (!it.bee) g.emit('miss', { t: it.t + GOOD, i });
      }
    });
  };
  g.over = (t) => t >= T && !g.pending;
  g.result = () => ({ score: g.score, pass: g.popped >= p.goal, count: g.popped, goal: p.goal });
  return g;
}
