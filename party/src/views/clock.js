// 마음 시계 view: a theatre stage with a big chrome stopwatch whose digits hide under a cloud.
// Cards = the three tries (each shows its stopped time, judgement and points). Nothing on this stage
// loops or blinks (the backdrop is still), so no rhythm can be read off the screen while counting.
import { stopwatch } from '../art.js';
import { hero, heroWatch } from '../chars.js';
import { LATE, TRIES } from '../games/clock.js';
import { el, flash } from './fx.js';
import { panels } from './panels.js';
import { scene } from './scene.js';
import { cloudArt } from '../art.js';

const fmt = (x, d) => (d === 0 ? String(Math.round(x)) : x.toFixed(d));
const LABEL = { perfect: 'PERFECT!', good: 'GOOD!', close: 'CLOSE!', far: 'FAR...', timeout: 'TIME UP!' };
const KIND = { perfect: 'perfect', good: 'good', close: 'great', far: 'miss', timeout: 'miss' };

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-clock';
  scene(stage, 'clock', { still: true, seed: 13 });
  const play = el('div', 'play', '', stage);
  const target = el('div', 'target', '', play);
  const watch = el('div', 'watchbox', stopwatch() + `<div class="digits"></div><div class="cloud">${cloudArt()}</div><div class="err"></div>`, play);
  const digits = watch.querySelector('.digits'), err = watch.querySelector('.err');
  const holder = el('div', 'clockdog', heroWatch(), play);
  const cards = panels(stage, [0, 1, 2].map((k) => ({
    tag: `TRY ${k + 1}`, face: hero('happy'), label: 'SCORE', unit: ' pts', cam: `<i class="wait">READY</i>`,
  })));
  cards.forEach((c) => c.set('0', null));
  let lastTry = -1, lastTarget = null, lastDigits = '', lastCls = '', lastNow = -1;

  return {
    draw(t) {
      // The first target stays hidden ('?') through the briefing and READY; it shows when play starts.
      const tg = t < 0 ? '?' : fmt(g.target, g.p.digits);
      if (tg !== lastTarget) { lastTarget = tg; target.innerHTML = `<small>TARGET 목표</small><b>${tg}${t < 0 ? '' : '<i>초</i>'}</b>`; }
      const ph = g.phase;
      let v = 0, hidden = false;
      if (ph === 'run') { v = t - g.start; hidden = v >= g.p.hide; }
      if (ph === 'reveal') {
        const tr = g.tries.at(-1);
        v = tr.timeout ? tr.target + LATE : tr.target + tr.err;
      }
      const dv = v.toFixed(2);
      if (dv !== lastDigits) { lastDigits = dv; digits.textContent = dv; }
      const cls = `${hidden ? 'h' : ''}${ph}`;
      if (cls !== lastCls) {
        lastCls = cls;
        watch.classList.toggle('hidden', hidden);
        watch.classList.toggle('idle', ph === 'show');
        watch.classList.toggle('reveal', ph === 'reveal');
      }
      const now = g.done ? -1 : Math.min(TRIES - 1, g.tries.length);
      if (now !== lastNow) { lastNow = now; cards.forEach((c, k) => c.state('now', k === now)); }
      if (ph === 'reveal' && lastTry !== g.tries.length) {
        lastTry = g.tries.length;
        const tr = g.tries.at(-1), k = g.tries.length - 1;
        err.innerHTML = tr.timeout ? '시간 끝' : `오차 ${tr.err >= 0 ? '+' : '−'}${Math.abs(tr.err).toFixed(2)}초`;
        if (cards[k]) {
          cards[k].cam.innerHTML = `<i class="tw2">${stopwatch()}</i><b class="tt">${dv}</b>`;
          cards[k].set(String(tr.pts), tr.timeout ? 'TIME' : `${tr.err >= 0 ? '+' : '−'}${Math.abs(tr.err).toFixed(Math.abs(tr.err) >= 1 ? 1 : 2)}s`);
        }
      }
      if (ph !== 'reveal' && err.textContent) err.textContent = '';
    },
    on(e) {
      if (e.k === 'go') return ctx.sound('go');
      if (LABEL[e.k]) {
        flash(holder, 'press', 160);
        const k = Math.min(TRIES, g.tries.length) - 1;
        cards[k]?.judge(KIND[e.k], LABEL[e.k]);
        ctx.sound(e.k === 'perfect' ? 'perfect' : e.k === 'good' ? 'good' : 'miss');
      }
    },
    pad: () => [0, 1, 2].map(() => ({ label: '톡', icon: 'tap', wait: !g.accepting() })),
    lcd: () => ({ text: `${Math.min(TRIES, g.tries.length + (g.done ? 0 : 1))}/${TRIES}`, label: 'TRY' }),
    prog: () => g.total,
  };
}
