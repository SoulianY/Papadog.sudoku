// 밧줄 오르기 view: the rope scrolls down as Papadog climbs; flag at the goal, bell at the top.
import { bell as bellArt, dogHead } from '../art.js';
import { burst, el, minus, word } from './fx.js';

const STEP = 16; // px per step

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-gym';
  const world = el('div', 'rope-world', '', stage);
  const rope = el('div', 'rope', '', world);
  const ticks = el('div', 'ticks', '', world);
  const marks = [];
  for (let k = 0; k <= g.p.top; k += 2) {
    const m = el('div', 'tick' + (k % 10 === 0 ? ' big' : ''), k % 10 === 0 ? String(k) : '', ticks);
    marks.push([k, m]);
  }
  const flag = el('div', 'flag', `<span>GOAL ${g.p.goal}</span>`, world);
  const bell = el('div', 'bell', bellArt(), world);
  const climber = el('div', 'climber', `<svg viewBox="0 0 100 100">${dogHead('happy')}</svg><i class="paw l"></i><i class="paw r"></i>`, stage);
  const bar = el('div', 'minibar', `<i class="fill"></i><i class="goal"></i><b>${bellArt()}</b>`, stage);
  bar.querySelector('.goal').style.bottom = (g.p.goal / g.p.top) * 100 + '%';
  let shown = 0;

  return {
    draw() {
      shown += (g.h - shown) * 0.35;
      const H = stage.clientHeight, base = H * 0.62;
      const y = (k) => base - (k - shown) * STEP;
      rope.style.backgroundPositionY = shown * STEP + 'px';
      for (const [k, m] of marks) m.style.top = y(k) + 'px';
      flag.style.top = y(g.p.goal) + 'px';
      flag.classList.toggle('passed', g.h >= g.p.goal);
      bell.style.top = y(g.p.top) - 40 + 'px';
      climber.dataset.side = g.side ?? '';
      bar.querySelector('.fill').style.height = Math.min(1, g.h / g.p.top) * 100 + '%';
    },
    on(e) {
      if (e.k === 'climb') ctx.sound('climb');
      if (e.k === 'slip') { ctx.sound('slip'); minus(stage, 36, 50, '−1칸'); climber.classList.remove('slip'); void climber.offsetWidth; climber.classList.add('slip'); }
      if (e.k === 'top') { ctx.sound('bell'); burst(stage, 50, 30, '#ffe14a', 12); word(stage, 'best', 50, 22, 'TOP!', 800); }
    },
    pad: () => [{ label: '왼발', icon: 'paw' }, { off: true }, { label: '오른발', icon: 'paw' }],
    lcd: (t) => ({ time: Math.max(0, g.p.T - t) }),
    prog: () => g.h,
  };
}
