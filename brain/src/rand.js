// Random helpers over an rng() in [0, 1).
export const int = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1)); // inclusive
export const pick = (rng, list) => list[Math.floor(rng() * list.length)];
export function shuffle(rng, list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const sample = (rng, list, n) => shuffle(rng, list).slice(0, n);
// Seeded generator for tests.
export const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
