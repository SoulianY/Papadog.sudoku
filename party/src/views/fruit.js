// 과일 바구니 view: three coloured lanes over the three buttons, baskets on the line.
import { basket, fruit } from '../art.js';
import { LOCK } from '../games/fruit.js';
import { burst, el, flash, word } from './fx.js';

const LINE = 82;
const X = [16.67, 50, 83.33];

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-fruit';
  const lanes = X.map((x, i) => el('div', `lane lane${i}`, '', stage));
  el('div', 'basketline', '', stage).style.top = LINE + '%';
  const baskets = X.map((x) => {
    const b = el('div', 'basketbox', basket() + '<i class="lockring"></i>', stage);
    b.style.left = x + '%';
    b.style.top = LINE + '%';
    return b;
  });
  const items = g.p.fruits.map((f) => {
    const e = el('div', 'item fr' + (f.double ? ' double' : ''), fruit(f.lane), stage);
    e.style.left = X[f.lane] + '%';
    e.style.display = 'none';
    return e;
  });

  return {
    draw(t) {
      g.p.fruits.forEach((f, i) => {
        const e = items[i], j = g.judged[i];
        const pr = (t - (f.t - g.p.fall)) / g.p.fall;
        if (pr < -0.08 || (j && j !== 'miss') || pr > 1.3) { e.style.display = 'none'; return; }
        e.style.display = '';
        e.style.top = pr * LINE + '%';
        e.classList.toggle('missed', j === 'miss');
      });
      baskets.forEach((b, i) => {
        const left = g.lockUntil[i] - t;
        b.classList.toggle('locked', left > 0);
        lanes[i].classList.toggle('locked', left > 0);
        if (left > 0) b.style.setProperty('--lock', left / LOCK);
      });
    },
    on(e) {
      if (e.k === 'perfect' || e.k === 'good') {
        flash(baskets[e.b], 'catch', 180);
        burst(stage, X[e.b], LINE - 4, ['#ff6b78', '#7dff8e', '#7fb0ff'][e.b], 7);
        word(stage, e.k, X[e.b], LINE + 9, undefined, 450);
        ctx.sound(e.k);
      }
      if (e.k === 'lock') { flash(baskets[e.b], 'shake', 300); ctx.buzz(60); ctx.sound('miss'); }
      if (e.k === 'miss') { word(stage, 'miss', X[e.b], LINE + 9, 'SPLAT!', 450); }
    },
    pad: (t) => ['사과', '배', '블루베리'].map((label, i) => ({ label, icon: ['apple', 'pear', 'berry'][i], locked: g.lockUntil[i] > t ? (g.lockUntil[i] - t) / LOCK : 0 })),
    lcd: (t) => ({ time: Math.max(0, g.p.T - t) }),
    prog: () => g.caught,
  };
}
