// 과일 바구니 view: an orchard stage at sunset; the three colour cards are the three lanes, each with its
// basket on the line and its own score. Judgements sit on the basket, below the line (UX §2.7).
import { FRUIT_COLORS, basket, fruit } from '../art.js';
import { LOCK } from '../games/fruit.js';
import { burst, el, flash, sfx } from './fx.js';
import { panels } from './panels.js';
import { scene } from './scene.js';

const LINE = 80; // basket line, % of the lane (viewfinder) height
const TAG = ['사과', '배', '블루베리'];

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-fruit';
  scene(stage, 'orchard', { seed: 7 });
  const cards = panels(stage, [0, 1, 2].map((i) => ({ tag: TAG[i], face: fruit(i), label: 'SCORE', unit: ' pts' })), { tall: true });
  const lanes = cards.map((c) => c.cam);
  const baskets = lanes.map((lane, i) => {
    el('i', 'lanebeam', '', lane);
    el('i', 'basketline', '', lane).style.top = LINE + '%';
    const b = el('i', 'basketbox', basket(FRUIT_COLORS[i]) + '<i class="lockring"></i>', lane);
    b.style.top = LINE + '%';
    return b;
  });
  const items = g.p.fruits.map((f) => {
    const e = el('i', 'item fr' + (f.double ? ' double' : ''), `<i>${fruit(f.lane)}</i>`, lanes[f.lane]);
    e.style.display = 'none';
    return e;
  });
  const pts = [0, 0, 0], caught = [0, 0, 0];
  cards.forEach((c) => c.set('0', 0));
  const shown = [], locked = [];

  return {
    draw(t) {
      g.p.fruits.forEach((f, i) => {
        const e = items[i], j = g.judged[i];
        const pr = (t - (f.t - g.p.fall)) / g.p.fall;
        const vis = !(pr < -0.08 || (j && j !== 'miss') || pr > 1.25);
        if (vis !== shown[i]) { shown[i] = vis; e.style.display = vis ? '' : 'none'; }
        if (!vis) return;
        e.style.transform = `translate(-50%, -50%) translateY(${(pr * LINE).toFixed(2)}cqh)`;
        e.classList.toggle('missed', j === 'miss');
      });
      baskets.forEach((b, i) => {
        const left = g.lockUntil[i] - t;
        const on = left > 0;
        if (on !== locked[i]) { locked[i] = on; b.classList.toggle('locked', on); cards[i].state('locked', on); }
        if (on) b.style.setProperty('--lock', (left / LOCK).toFixed(3));
      });
    },
    on(e) {
      if (e.k === 'perfect' || e.k === 'good') {
        flash(baskets[e.b], 'catch', 180);
        burst(lanes[e.b], 50, LINE - 4, ['#ff6b78', '#7dff8e', '#7fb0ff'][e.b], 8);
        pts[e.b] += e.k === 'perfect' ? g.p.pts[0] : g.p.pts[1];
        caught[e.b]++;
        cards[e.b].set(pts[e.b].toLocaleString('en-US'), caught[e.b]);
        cards[e.b].judge(e.k, e.k === 'perfect' ? 'PERFECT!' : 'GOOD!');
        ctx.sound(e.k);
      }
      if (e.k === 'lock') { flash(baskets[e.b], 'shake', 300); ctx.buzz(60); ctx.sound('miss'); }
      if (e.k === 'miss') { cards[e.b].judge('miss', 'SPLAT!'); sfx(lanes[e.b], 'SPLAT!', 50, 94, -6, 400); }
    },
    pad: (t) => ['사과', '배', '블루베리'].map((label, i) => ({ label, icon: ['apple', 'pear', 'berry'][i], locked: g.lockUntil[i] > t ? (g.lockUntil[i] - t) / LOCK : 0 })),
    lcd: (t) => ({ time: Math.max(0, g.p.T - t) }),
    prog: () => g.caught,
  };
}
