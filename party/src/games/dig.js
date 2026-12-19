// [Bonus] 땅파기: mash any button; 10 points a press; 66 ms limit across buttons (GDD §4.8).
import { MASH, core } from './common.js';

export const T = 10;

export function make() {
  return { T };
}

export function create(p) {
  const g = core({ p, count: 0, last: -1 });
  g.press = (b, t) => {
    if (t > T || t - g.last < MASH) return;
    g.last = t;
    g.count++;
    g.emit('dig', { b, t });
  };
  g.advance = () => {};
  g.over = (t) => t >= T;
  g.result = () => ({ score: g.count * 10, pass: null, count: g.count });
  return g;
}
