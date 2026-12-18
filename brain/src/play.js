// Runs one minigame for DURATION seconds in the play screen. A minigame is { round(r) }: it builds
// one question (or one wave) in r.stage / r.pad and reports back through r:
//   r.right() / r.wrong()  answer a question: score (or not), level up (or down), next round
//   r.hit(w) / r.miss()    single taps inside a longer round (w scales the points)
//   r.next()               end the round: level up if nothing was missed in it, else down
//   r.after(ms, fn), r.frame(fn(dt, t))  timers and animation that stop with the round
//   r.live                 false once the round has ended (late taps are ignored)
// Points for a right answer are 10 × level; the level runs 1–10.

export const DURATION = 36;
// The score as five digits with the leading zeros dimmed: 1840 → <i>0</i>1,840.
const digits = (n) => {
  const s = String(n).padStart(5, '0'), t = `${s.slice(0, -3)},${s.slice(-3)}`;
  const lead = t.match(/^[0,]*/)[0].length;
  return `<i>${t.slice(0, Math.min(lead, t.length - 1))}</i>${t.slice(Math.min(lead, t.length - 1))}`;
};
const MARK = {
  ok: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="34" fill="none" stroke="#0b4a25" stroke-width="24"/><circle cx="50" cy="50" r="34" fill="none" stroke="#46e08a" stroke-width="13"/></svg>',
  no: '<svg viewBox="0 0 100 100"><path d="M22 22l56 56M78 22L22 78" stroke="#7a1a12" stroke-width="26" stroke-linecap="round"/><path d="M22 22l56 56M78 22L22 78" stroke="#ff5b4d" stroke-width="14" stroke-linecap="round"/></svg>',
};

export function run(game, v, onEnd) {
  let score = 0, combo = 0, level = 1, left = DURATION, running = true, paused = false;
  let round = null, cleanup = null, gap = null;

  const show = () => {
    v.score.innerHTML = digits(score);
    v.combo.textContent = combo > 1 ? `COMBO x${combo}!` : '';
    v.lv.textContent = String(level).padStart(2, '0');
    v.fill.style.width = `${level * 10}%`;
    v.stars.forEach((s, i) => s.classList.toggle('on', level >= (i + 1) * 2));
    v.time.textContent = `${left.toFixed(1)}s`;
    v.time.classList.toggle('low', left <= 8);
  };
  const flash = (kind) => { v.flash.innerHTML = MARK[kind]; };
  // Restart a one-shot CSS animation class.
  const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const pop = (n) => { v.pop.textContent = `+${n} pts`; kick(v.pop, 'on'); kick(v.score, 'bump'); if (combo > 1) kick(v.combo, 'bump'); };

  function stopRound() {
    if (!round) return;
    round.done = true;
    round.timers.forEach(clearTimeout);
    round.loops.forEach(cancelAnimationFrame);
    cleanup?.();
    cleanup = null;
  }

  function start() {
    v.stage.replaceChildren();
    v.pad.replaceChildren();
    v.pad.className = 'pad';
    v.flash.replaceChildren();
    const R = { done: false, timers: new Set(), loops: new Set(), missed: false };
    round = R;
    const end = (ok) => {
      stopRound();
      const was = level;
      level = Math.min(10, Math.max(1, level + (ok ? 1 : -1)));
      show();
      if (level > was) kick(v.lv, 'bump');
      gap = setTimeout(() => running && start(), ok ? 420 : 700);
    };
    const r = {
      stage: v.stage, pad: v.pad, level, rng: Math.random,
      get live() { return running && !R.done; },
      hit(w = 1) {
        if (!r.live) return;
        const n = Math.max(1, Math.round(10 * level * w));
        score += n; combo++; pop(n); show();
      },
      miss() {
        if (!r.live) return;
        R.missed = true; combo = 0; navigator.vibrate?.(30); show();
      },
      right() { if (!r.live) return; r.hit(); flash('ok'); end(true); },
      wrong() { if (!r.live) return; r.miss(); flash('no'); end(false); },
      next() { if (!r.live) return; end(!R.missed); },
      after(ms, fn) {
        const id = setTimeout(() => { R.timers.delete(id); if (r.live) fn(); }, ms);
        R.timers.add(id);
      },
      frame(fn) {
        let last = performance.now();
        const step = (t) => {
          if (!r.live) return;
          const dt = Math.min(0.05, (t - last) / 1000);
          last = t;
          if (fn(dt, t) === false) return;
          const id = requestAnimationFrame(step);
          R.loops.add(id);
        };
        R.loops.add(requestAnimationFrame(step));
      },
    };
    cleanup = game.round(r) ?? null;
  }

  // The clock runs on animation frames, so it stops while the app is in the background.
  let last = performance.now();
  const tick = (t) => {
    if (!running || paused) return;
    left = Math.max(0, left - Math.min(0.1, (t - last) / 1000));
    last = t;
    show();
    if (left <= 0) return finish();
    requestAnimationFrame(tick);
  };
  function finish() {
    running = false;
    clearTimeout(gap);
    stopRound();
    onEnd(score);
  }

  show();
  start();
  requestAnimationFrame(tick);
  return {
    // Leaving the screen: no result.
    stop() { running = false; clearTimeout(gap); stopRound(); },
    // Pausing drops the round on screen; resuming starts a new one.
    pause() { if (!running || paused) return; paused = true; clearTimeout(gap); stopRound(); },
    resume() {
      if (!running || !paused) return;
      paused = false;
      last = performance.now();
      start();
      requestAnimationFrame(tick);
    },
  };
}
