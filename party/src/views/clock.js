// 마음 시계 view: target time on top, a stopwatch that hides its digits under a cloud.
import { dog, stopwatch } from '../art.js';
import { LATE, TRIES } from '../games/clock.js';
import { el, word } from './fx.js';

const fmt = (x, d) => (d === 0 ? String(Math.round(x)) : x.toFixed(d));
const LABEL = { perfect: 'PERFECT!', good: 'GOOD!', close: 'CLOSE!', far: 'FAR...', timeout: 'TIME UP!' };

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-clock';
  const target = el('div', 'target', '', stage);
  const watch = el('div', 'watchbox', stopwatch() + '<div class="digits"></div><div class="cloud"><i></i><i></i><i></i></div><div class="err"></div>', stage);
  const digits = watch.querySelector('.digits'), err = watch.querySelector('.err');
  el('div', 'clockdog', dog('happy'), stage);
  let lastTry = -1;

  return {
    draw(t) {
      target.innerHTML = `<small>TARGET 목표</small><b>${fmt(g.target, g.p.digits)}<i>초</i></b>`;
      const ph = g.phase;
      let v = 0, hidden = false;
      if (ph === 'run') { v = t - g.start; hidden = v >= g.p.hide; }
      if (ph === 'reveal') {
        const tr = g.tries.at(-1);
        v = tr.timeout ? tr.target + LATE : tr.target + tr.err;
      }
      digits.textContent = v.toFixed(2);
      watch.classList.toggle('hidden', hidden);
      watch.classList.toggle('idle', ph === 'show');
      watch.classList.toggle('reveal', ph === 'reveal');
      if (ph === 'reveal' && lastTry !== g.tries.length) {
        lastTry = g.tries.length;
        const tr = g.tries.at(-1);
        err.innerHTML = tr.timeout ? '시간 끝 · 0점' : `${tr.err >= 0 ? '+' : '−'}${Math.abs(tr.err).toFixed(2)}초 · ${tr.pts}점`;
      }
      if (ph !== 'reveal') err.textContent = '';
    },
    on(e) {
      if (e.k === 'go') return ctx.sound('go');
      if (LABEL[e.k]) {
        word(stage, e.k === 'timeout' ? 'timeout' : e.k, 50, 26, LABEL[e.k], 900);
        ctx.sound(e.k === 'perfect' ? 'perfect' : e.k === 'good' ? 'good' : 'miss');
      }
    },
    pad: () => [0, 1, 2].map(() => ({ label: '톡', icon: 'tap', wait: !g.accepting() })),
    lcd: () => ({ text: `${Math.min(TRIES, g.tries.length + (g.done ? 0 : 1))}/${TRIES}`, label: 'TRY' }),
    prog: () => g.total,
  };
}
