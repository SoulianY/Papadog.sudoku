// 비눗방울 짝 view: bubbles fall to the clap line; Papadog's paws clap from both sides.
import { bee, bubble, dogHead } from '../art.js';
import { progress } from '../games/bubble.js';
import { burst, el, flash, minus, word } from './fx.js';

const LINE = 68; // clap line, % of stage height

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-bubble';
  el('div', 'clapline', '', stage).style.top = LINE + '%';
  const pawL = el('div', 'bigpaw l', '', stage), pawR = el('div', 'bigpaw r', '', stage);
  pawL.style.top = pawR.style.top = LINE + '%';
  const face = el('div', 'face', `<svg viewBox="0 0 100 100">${dogHead('happy')}</svg><i class="nose"></i>`, stage);
  const items = g.p.items.map((it) => {
    const e = el('div', it.bee ? 'item beeitem' : 'item', it.bee ? bee() : bubble(), stage);
    e.style.display = 'none';
    return e;
  });

  return {
    draw(t) {
      g.p.items.forEach((it, i) => {
        const e = items[i], j = g.judged[i];
        const pr = progress(g.p, it, t);
        const gone = j && j !== 'gone' && j !== 'miss' && j !== 'knocked';
        if (pr < -0.05 || gone || pr > 1.6) { e.style.display = 'none'; return; }
        e.style.display = '';
        e.style.top = pr * LINE + '%';
        e.classList.toggle('missed', j === 'miss');
        e.classList.toggle('knocked', j === 'knocked');
        e.classList.toggle('hold', it.stop != null && Math.abs(pr - it.stop) < 1e-6);
      });
      const stiff = t < g.stiffUntil;
      pawL.classList.toggle('sore', stiff);
      pawR.classList.toggle('sore', stiff);
    },
    on(e) {
      if (e.k === 'paw') return flash(e.b === 0 ? pawL : pawR, 'jab', 140);
      if (e.k === 'clap') { flash(pawL, 'clap', 160); flash(pawR, 'clap', 160); ctx.sound('clap'); }
      if (e.k === 'perfect' || e.k === 'good') { burst(stage, 50, LINE, e.k === 'perfect' ? '#ffe14a' : '#9fe9ff'); word(stage, e.k, 50, LINE + 13); ctx.sound('pop'); }
      if (e.k === 'empty') { word(stage, 'empty', 50, LINE + 13, 'EMPTY!'); minus(stage, 62, LINE - 8); ctx.buzz(60); }
      if (e.k === 'stung') { flash(face, 'stung', 700); word(stage, 'bee', 50, LINE + 13); minus(stage, 62, LINE - 8); ctx.sound('bee'); ctx.buzz(60); }
      if (e.k === 'miss') ctx.sound('miss');
    },
    pad: (t) => {
      const stiff = t < g.stiffUntil;
      return [{ label: '왼발', icon: 'paw', stiff }, { off: true }, { label: '오른발', icon: 'paw', stiff }];
    },
    lcd: (t) => ({ time: Math.max(0, g.p.T - t) }),
    prog: () => g.popped,
  };
}
