// Seeded randomness and the shared "minimum gaps + share out the slack" timetable (GDD §4.1).

// mulberry32: same seed → same sequence.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = (r, list) => list[Math.floor(r() * list.length)];
export const between = (r, lo, hi) => lo + (hi - lo) * r();

export function shuffle(r, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// n times inside [lo, hi]; gaps[i] is the minimum gap between time i and i+1 (a number = same for all).
// Slack = span − Σ minimum gaps, shared out by n+1 random weights (before the first, between, after the last).
export function timetable(r, n, lo, hi, gaps) {
  const g = Array.from({ length: Math.max(0, n - 1) }, (_, i) => (typeof gaps === 'number' ? gaps : gaps[i]));
  const slack = hi - lo - g.reduce((s, x) => s + x, 0);
  if (slack < 0) throw new Error('timetable: no room');
  const w = Array.from({ length: n + 1 }, () => r());
  const sum = w.reduce((s, x) => s + x, 0) || 1;
  const out = [];
  let t = lo + (slack * w[0]) / sum;
  for (let i = 0; i < n; i++) {
    if (i > 0) t += g[i - 1] + (slack * w[i]) / sum;
    out.push(t);
  }
  return out;
}
