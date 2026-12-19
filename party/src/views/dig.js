// 땅파기 view: Papadog tunnels down from the back garden; soil, bones, toys and gems scroll up, a depth
// scale runs down the right edge, a dust swirl when fast. Cards: how many digs each button made.
import { bone, coin, dog, dogHead, gem, pawArt, rock, toy } from '../art.js';
import { burst, el, flash, size } from './fx.js';
import { panels } from './panels.js';

const STEP = 7; // px per press
const SOIL_TILE = 120; // px, soil texture period

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-dig';
  const play = el('div', 'play', '', stage);
  const soil = el('div', 'soil', '', play);
  const world = el('div', 'dig-world', '<div class="surface"></div>', play);
  for (let k = 6; k < 240; k += 9) {
    const art = [bone, toy, gem, rock, coin, rock][k % 6]();
    const d = el('div', 'deco', art, world);
    d.style.left = (10 + ((k * 37) % 72)) + '%';
    d.style.top = k * STEP * 1.6 + 'px';
  }
  const depth = el('div', 'depth', '', play);
  for (let k = 0; k <= 400; k += 2) el('i', k % 10 === 0 ? 'big' : '', k % 10 === 0 ? `<b>${k}</b>` : '', depth).style.top = k * STEP * 1.6 + 'px';
  el('div', 'depthptr', '', play);
  el('div', 'tunnel', '', play);
  const digger = el('div', 'digger', `<svg viewBox="0 0 100 100">${dogHead('focus')}</svg><i class="paw l">${pawArt()}</i><i class="paw r">${pawArt()}</i><i class="swirl"></i>`, play);
  const cards = panels(stage, [0, 1, 2].map(() => ({ tag: '앞발', face: dog('happy'), label: 'DIG', cam: `<i class="dirt"></i><i class="dc">${pawArt()}</i>` })));
  const digs = [0, 0, 0];
  cards.forEach((c) => c.set('0', null));
  const recent = [];
  let shown = 0, fast = false;

  return {
    draw(t) {
      shown += (g.count - shown) * 0.3;
      const H = size(play).h, base = H * 0.52, off = shown * STEP;
      soil.style.transform = `translateY(${(-(off % SOIL_TILE)).toFixed(1)}px)`;
      world.style.transform = `translateY(${(base - off * 1.6).toFixed(1)}px)`;
      depth.style.transform = `translateY(${(base - off * 1.6).toFixed(1)}px)`;
      while (recent.length && t - recent[0] > 1) recent.shift();
      const f = recent.length >= 8;
      if (f !== fast) { fast = f; digger.classList.toggle('fast', f); }
    },
    on(e) {
      if (e.k !== 'dig') return;
      recent.push(e.t);
      ctx.sound('dig', recent.length);
      digger.dataset.side = e.b;
      flash(digger, 'hit', 120);
      digs[e.b]++;
      cards[e.b].set(String(digs[e.b]), null);
      flash(cards[e.b].el, 'hit', 220);
      if (g.count % 3 === 0) burst(play, 50 + (e.b - 1) * 14, 62, '#c8884c', 6);
    },
    pad: () => [0, 1, 2].map(() => ({ label: '앞발', icon: 'paw' })),
    lcd: (t) => ({ time: Math.max(0, g.p.T - t) }),
    prog: () => g.count,
  };
}
