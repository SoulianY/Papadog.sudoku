// [P2] 밧줄 오르기: red/blue in turn climbs; the same side twice slips one step (GDD §4.3).
import { MASH, at, core } from './common.js';

export const T = 10;
const GOAL = [30, 38, 46, 55, 65];

export function make(level) {
  const goal = at(GOAL, level);
  return { T, level, goal, top: goal * 2, per: Math.round(600 / goal) };
}

export function create(p) {
  const g = core({ p, h: 0, side: null, last: -1, endAt: null });
  g.press = (b, t) => {
    if (b === 1 || t > T || g.endAt != null || t - g.last < MASH) return;
    g.last = t;
    if (g.side === b) {
      g.h = Math.max(0, g.h - 1);
      g.emit('slip', { b, t });
    } else {
      g.h++;
      g.emit('climb', { b, t });
    }
    g.side = b;
    if (g.h >= p.top) {
      g.endAt = t + 0.3;
      g.emit('top', { t });
    }
  };
  g.advance = () => {};
  g.over = (t) => t >= T || (g.endAt != null && t >= g.endAt);
  g.result = () => ({ score: g.h * p.per, pass: g.h >= p.goal, count: g.h, goal: p.goal });
  return g;
}
