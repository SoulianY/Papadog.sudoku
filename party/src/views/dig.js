// 땅파기 view: Papadog digs down; soil layers, bones and toys scroll up; a dust swirl when fast.
import { bone, dogHead, gem, toy } from '../art.js';
import { burst, el } from './fx.js';

const STEP = 7; // px per press

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-dig';
  const soil = el('div', 'soil', '', stage);
  const deco = [];
  for (let k = 8; k < 200; k += 11) {
    const art = [bone, toy, gem][k % 3]();
    const d = el('div', 'deco', art, soil);
    d.style.left = (12 + ((k * 37) % 76)) + '%';
    deco.push([k, d]);
  }
  const digger = el('div', 'digger', `<svg viewBox="0 0 100 100">${dogHead('focus')}</svg><i class="paw l"></i><i class="paw r"></i><i class="swirl"></i>`, stage);
  const recent = [];
  let shown = 0;

  return {
    draw(t) {
      shown += (g.count - shown) * 0.3;
      const H = stage.clientHeight;
      soil.style.backgroundPositionY = -shown * STEP + 'px';
      for (const [k, d] of deco) d.style.top = H * 0.5 + (k - shown) * STEP * 1.6 + 'px';
      while (recent.length && t - recent[0] > 1) recent.shift();
      digger.classList.toggle('fast', recent.length >= 8);
    },
    on(e) {
      if (e.k !== 'dig') return;
      recent.push(e.t);
      ctx.sound('dig', recent.length);
      digger.dataset.side = e.b;
      digger.classList.remove('hit'); void digger.offsetWidth; digger.classList.add('hit');
      if (g.count % 3 === 0) burst(ctx.stage, 50 + (e.b - 1) * 14, 64, '#a8683c', 6);
    },
    pad: () => [0, 1, 2].map(() => ({ label: '앞발', icon: 'paw' })),
    lcd: (t) => ({ time: Math.max(0, g.p.T - t) }),
    prog: () => g.count,
  };
}
