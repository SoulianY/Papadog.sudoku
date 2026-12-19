// 땅파기 view: Papadog tunnels down from the back garden; soil, bones, toys and gems scroll up, a depth
// scale runs down the right edge, a dust swirl when fast. Cards: how many digs each button made.
import { bone, coin, gem, rock, toy } from '../art.js';
import { handArt, hero, heroHead } from '../chars.js';
import { burst, el, flash, size } from './fx.js';
import { panels } from './panels.js';

const STEP = 7; // px per press
const O = '#3a1a10';
const fossil = () => `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#d9c7a3" stroke="${O}" stroke-width="2.4"/><path d="M20 20m0-3a3 3 0 1 1-3 3 6 6 0 0 1 6-6 9 9 0 0 1 9 9 12 12 0 0 1-12 12" fill="none" stroke="#8a6a44" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const fishbone = () => `<svg viewBox="0 0 60 30"><path d="M6 15h40" stroke="#efe3c6" stroke-width="3" stroke-linecap="round"/><path d="M14 8l4 7-4 7M22 6l4 9-4 9M30 6l4 9-4 9M38 8l4 7-4 7" fill="none" stroke="#efe3c6" stroke-width="2.4" stroke-linecap="round"/><path d="M46 15l8-7v14z" fill="#efe3c6" stroke="${O}" stroke-width="1.6"/><circle cx="8" cy="13" r="2" fill="${O}"/></svg>`;
const SOIL_TILE = 120; // px, soil texture period

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-dig';
  const play = el('div', 'play', '', stage);
  const soil = el('div', 'soil', '', play);
  const world = el('div', 'dig-world', '<div class="surface"></div>', play);
  // Strata bands and roots, then a dense scatter of finds (rocks, bones, fossils, toys, coins, gems).
  el('div', 'strata', '<i class="roots"></i>', world);
  const FINDS = [bone, rock, fossil, toy, rock, coin, fishbone, gem, rock, bone];
  for (let k = 4; k < 240; k += 4) {
    const n = (k * 7 + 3) % FINDS.length;
    const d = el('div', 'deco' + (FINDS[n] === rock ? ' small' : ''), FINDS[n](), world);
    d.style.left = (4 + ((k * 37) % 84)) + '%';
    d.style.top = k * STEP * 1.6 + 'px';
    d.style.rotate = ((k * 29) % 50) - 25 + 'deg';
  }
  const depth = el('div', 'depth', '', play);
  for (let k = 0; k <= 400; k += 2) el('i', k % 10 === 0 ? 'big' : '', k % 10 === 0 ? `<b>${k}</b>` : '', depth).style.top = k * STEP * 1.6 + 'px';
  el('div', 'depthptr', '', play);
  el('div', 'tunnel', '', play);
  const digger = el('div', 'digger', `<svg viewBox="0 0 100 100">${heroHead('focus')}</svg><i class="paw l">${handArt()}</i><i class="paw r">${handArt()}</i><i class="swirl"></i>`, play);
  const cards = panels(stage, [0, 1, 2].map(() => ({ tag: '파기', face: hero('happy'), label: 'DIG', cam: `<i class="dirt"></i><i class="dc">${handArt()}</i>` })));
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
    pad: () => [0, 1, 2].map(() => ({ label: '파기', icon: 'paw' })),
    lcd: (t) => ({ time: Math.max(0, g.p.T - t) }),
    prog: () => g.count,
  };
}
