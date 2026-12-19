// One run of the arcade: fixed lap of 8 stages, level = lap (max 5), score multiplier,
// three hearts lost on a missed goal (GDD §3).
import { ORDER } from './games/index.js';

export const HEARTS = 3;
export const levelOf = (lap) => Math.min(5, lap);
export const multOf = (lap) => 1 + 0.5 * (lap - 1);
export const briefFirst = 2.5;
export const briefAgain = 1.2;

export function newRun(seed) {
  return { seed, lap: 1, slot: 0, hearts: HEARTS, total: 0, cleared: 0, seen: [] };
}

export function stageOf(run) {
  const id = ORDER[run.slot];
  return {
    id, lap: run.lap, slot: run.slot, level: levelOf(run.lap), mult: multOf(run.lap),
    brief: run.seen.includes(id) ? briefAgain : briefFirst,
    seed: (run.seed * 7919 + run.lap * 131 + run.slot * 17) >>> 0,
  };
}

// res = { score, pass } (pass is null for the bonus). Returns what the result screen shows.
export function record(run, res) {
  const st = stageOf(run);
  const gained = Math.round(res.score * st.mult);
  run.total += gained;
  if (res.pass === false) run.hearts--;
  if (res.pass === true) run.cleared++;
  if (!run.seen.includes(st.id)) run.seen.push(st.id);
  run.slot++;
  if (run.slot === ORDER.length) { run.slot = 0; run.lap++; }
  return { gained, raw: res.score, mult: st.mult, pass: res.pass, over: run.hearts <= 0 };
}
