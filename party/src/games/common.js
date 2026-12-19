// Shared judging bits. Times are game seconds (0 = play starts).
export const PERFECT = 0.05;
export const GOOD = 0.12;
export const PAIR = 0.08; // two buttons this close count as "together" (bubble, rps)
export const MASH = 0.066; // rope and dig: a second press within 66 ms (any button) is dropped

export const grade = (dt) => (Math.abs(dt) <= PERFECT ? 'perfect' : Math.abs(dt) <= GOOD ? 'good' : null);

// Level 1–5 → the column of a per-level table.
export const at = (row, level) => row[Math.min(5, Math.max(1, level)) - 1];

// Every game core keeps the events it produced for the view (sound, effects) in `ev`.
export function core(obj) {
  obj.ev = [];
  obj.emit = (k, more = {}) => obj.ev.push({ k, ...more });
  return obj;
}
