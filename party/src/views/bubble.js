// 비눗방울 짝 view: an underwater stage; bubbles sink to the clap line in the middle column, 하루's
// hands clap from the red and blue columns. Cards: left hand timing / clap result / right hand timing.
import { bee, bubble } from '../art.js';
import { handArt, heroHead } from '../chars.js';
import { grade } from '../games/common.js';
import { progress } from '../games/bubble.js';
import { burst, el, flash, minus } from './fx.js';
import { panels } from './panels.js';
import { scene } from './scene.js';

const LINE = 62; // clap line, % of play height (하루's face sits below it, clear of the ring)
const ms = (s) => `${s >= 0 ? '+' : '−'}${Math.round(Math.abs(s) * 1000)}ms`;

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-bubble';
  scene(stage, 'aqua', { seed: 17 });
  const play = el('div', 'play', '', stage);
  el('div', 'clapline', '', play).style.top = LINE + '%';
  el('div', 'clapring', '', play).style.top = LINE + '%';
  const handL = el('div', 'bighand l', handArt(undefined, undefined, { arm: true }), play), handR = el('div', 'bighand r', handArt(undefined, undefined, { arm: true }), play);
  handL.style.top = handR.style.top = LINE + '%';
  const face = el('div', 'face', `<svg viewBox="0 0 100 100"><g class="h-ok">${heroHead('happy')}</g><g class="h-ouch">${heroHead('ouch')}</g></svg><i class="nose"></i>`, play);
  const items = g.p.items.map((it) => {
    const e = el('div', it.bee ? 'item beeitem' : 'item', `<i>${it.bee ? bee() : bubble()}</i>`, play);
    e.style.display = 'none';
    return e;
  });
  const handCam = (r) => `<i class="ms"></i><i class="pc" style="transform:translate(-50%,-50%) rotate(${r}deg)">${handArt()}</i>`;
  const cards = panels(stage, [
    { tag: '왼손', face: handArt(), label: 'HIT', cam: handCam(90) },
    { tag: '짝!', face: `<svg viewBox="0 0 100 100">${heroHead('happy')}</svg>`, label: 'SCORE', unit: ' pts', cam: `<i class="pc">${bubble()}</i>` },
    { tag: '오른손', face: handArt(), label: 'HIT', cam: handCam(-90) },
  ]);
  const msL = cards[0].cam.querySelector('.ms'), msR = cards[2].cam.querySelector('.ms');
  const hits = [0, 0, 0];
  cards.forEach((c) => c.set('0', null));
  let first = null, second = null, shown = [];

  return {
    draw(t) {
      g.p.items.forEach((it, i) => {
        const e = items[i], j = g.judged[i];
        const pr = progress(g.p, it, t);
        const gone = j && j !== 'gone' && j !== 'miss' && j !== 'knocked';
        const vis = !(pr < -0.05 || gone || pr > 1.6);
        if (vis !== shown[i]) { shown[i] = vis; e.style.display = vis ? '' : 'none'; }
        if (!vis) return;
        e.style.transform = `translate(-50%, -50%) translateY(${(pr * LINE).toFixed(2)}cqh)`;
        e.classList.toggle('missed', j === 'miss');
        e.classList.toggle('knocked', j === 'knocked');
        e.classList.toggle('hold', it.stop != null && Math.abs(pr - it.stop) < 1e-6);
      });
      const stiff = t < g.stiffUntil;
      handL.classList.toggle('sore', stiff);
      handR.classList.toggle('sore', stiff);
    },
    on(e) {
      if (e.k === 'hand') { first = { b: e.b, t: e.t }; second = null; return flash(e.b === 0 ? handL : handR, 'jab', 140); }
      if (e.k === 'clap') {
        if (first) second = { b: 2 - first.b, t: e.t };
        flash(handL, 'clap', 160); flash(handR, 'clap', 160); ctx.sound('clap');
      }
      if (e.k === 'perfect' || e.k === 'good') {
        const it = g.p.items[e.i];
        burst(play, 50, LINE, e.k === 'perfect' ? '#ffe14a' : '#9fe9ff', 10);
        cards[1].judge(e.k, e.k === 'perfect' ? 'PERFECT!' : 'GOOD!', e.k === 'perfect' ? 'POP!!' : '');
        cards[1].set(g.score.toLocaleString('en-US'), g.popped);
        // Each hand's own timing against the bubble, in its own card.
        for (const p of [first, second]) {
          if (!p) continue;
          const d = p.t - it.t, k = grade(d);
          hits[p.b]++;
          cards[p.b].set(String(hits[p.b]), null);
          (p.b === 0 ? msL : msR).textContent = ms(d);
          cards[p.b].judge(k === 'perfect' ? 'great' : k ? 'good' : 'miss', k === 'perfect' ? 'GREAT!' : k ? 'GOOD!' : d < 0 ? 'EARLY' : 'LATE');
        }
        ctx.sound('pop');
      }
      if (e.k === 'empty') { cards[1].judge('miss', 'MISS', 'EMPTY'); minus(play, 62, LINE - 8); ctx.buzz(60); cards[1].set(g.score.toLocaleString('en-US'), g.popped); }
      if (e.k === 'stung') { flash(face, 'stung', 700); cards[1].judge('wrong', 'OUCH!'); minus(play, 62, LINE - 8); ctx.sound('bee'); ctx.buzz(60); cards[1].set(g.score.toLocaleString('en-US'), g.popped); }
      if (e.k === 'knocked' && first) cards[first.b].judge('miss', 'ONE PAW');
      if (e.k === 'miss') { cards[1].judge('miss', 'MISS'); ctx.sound('miss'); }
    },
    pad: (t) => {
      const stiff = t < g.stiffUntil;
      return [{ label: '왼손', icon: 'hand', stiff }, { off: true }, { label: '오른손', icon: 'hand', stiff }];
    },
    lcd: (t) => ({ time: Math.max(0, g.p.T - t) }),
    prog: () => g.popped,
  };
}
