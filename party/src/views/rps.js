// 가위바위보 명령 view: a TV game show; the MC 레오 shows a hand under a marquee order board, a ring
// shows the time left. Cards = the three hands you can throw (가위 / 바위 / 보), each with its own score.
import { markNo, markOk } from '../art.js';
import { hand, hero, host as hostArt } from '../chars.js';
import { el, flash, minus } from './fx.js';
import { panels } from './panels.js';
import { scene } from './scene.js';

const ORDER = { win: '이겨라!', draw: '비겨라!', lose: '져라!' };
const ORDER_EN = { win: 'WIN!', draw: 'DRAW!', lose: 'LOSE!' };
const SKIN = '#ffe3d1'; // 레오's hands, in the cards

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-show';
  scene(stage, 'show', { seed: 29 });
  const play = el('div', 'play', '', stage);
  const host = el('div', 'host', hostArt(), play);
  const order = el('div', 'order', '', play);
  const ringBox = el('div', 'ringbox', `<svg viewBox="0 0 120 120" class="ring"><circle cx="60" cy="60" r="54" class="track"/><circle cx="60" cy="60" r="54" class="left" pathLength="100"/></svg><div class="handslot"></div>`, play);
  const slot = ringBox.querySelector('.handslot'), left = ringBox.querySelector('.left');
  const mark = el('div', 'mark', '', play);
  const cards = panels(stage, ['가위', '바위', '보'].map((tag, h) => ({
    tag, face: hero('happy'), label: 'SCORE', unit: ' pts', cam: `<i class="hc">${hand(h, SKIN)}</i>`,
  })));
  const right = [0, 0, 0];
  cards.forEach((c) => c.set('0', 0));
  let shownQ = -1, lastF = -1, lastHurry = null, lastDim = null, tease = 0;

  return {
    draw(t) {
      // Before play starts (briefing) the first question stays hidden.
      const key = t < 0 ? 'wait' : g.qi;
      if (shownQ !== key && t < 0) {
        shownQ = key;
        order.innerHTML = '<b>?</b><small>READY</small>';
        order.dataset.order = '';
        slot.innerHTML = '';
      } else if (shownQ !== key) {
        const q = g.p.qs[g.qi];
        shownQ = key;
        order.innerHTML = `<b>${ORDER[q.order]}</b><small>${ORDER_EN[q.order]}</small>`;
        order.dataset.order = q.order;
        slot.innerHTML = hand(q.hand);
        flash(slot, 'pop', 200);
        mark.className = 'mark';
      }
      const f = g.phase === 'ask' ? Math.max(0, 1 - (t - g.qStart) / g.p.limit) : 0;
      const fo = Math.round(f * 200) / 2;
      if (fo !== lastF) { lastF = fo; left.style.strokeDashoffset = 100 - fo; }
      const hurry = f < 0.35;
      if (hurry !== lastHurry) { lastHurry = hurry; left.classList.toggle('hurry', hurry); }
      const dim = g.phase !== 'ask';
      if (dim !== lastDim) { lastDim = dim; ringBox.classList.toggle('dim', dim); }
    },
    on(e) {
      if (e.k === 'right') {
        mark.className = 'mark ok'; mark.innerHTML = markOk(); ctx.sound('right');
        right[e.b]++;
        cards[e.b].set((right[e.b] * g.p.per).toLocaleString('en-US'), right[e.b]);
        cards[e.b].judge('great', 'GREAT!');
      }
      if (e.k === 'wrong') {
        mark.className = 'mark no'; mark.innerHTML = markNo(); ctx.sound('wrong'); ctx.buzz(60);
        minus(play, 80, 40);
        cards[e.b].judge('wrong', 'MISS!');
        host.innerHTML = hostArt('tease');
        clearTimeout(tease); // a second miss keeps the teasing face for its full 0.6 s
        tease = setTimeout(() => { host.innerHTML = hostArt(); }, 600);
      }
      if (e.k === 'timeout') { mark.className = 'mark late'; mark.textContent = 'TIME!'; ctx.sound('miss'); }
    },
    pad: () => [{ label: '가위', icon: 'scissors' }, { label: '바위', icon: 'rock' }, { label: '보', icon: 'paper' }],
    lcd: (t) => ({ time: Math.max(0, g.p.T - t) }),
    prog: () => g.count,
  };
}
