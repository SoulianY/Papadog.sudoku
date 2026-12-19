// 가위바위보 명령 view: the raccoon shows a hand, the order sits above it, a ring shows the time left.
import { hand, raccoon, tongueOut } from '../art.js';
import { el, flash, minus, word } from './fx.js';

const ORDER = { win: '이겨라!', draw: '비겨라!', lose: '져라!' };
const ORDER_EN = { win: 'WIN!', draw: 'DRAW!', lose: 'LOSE!' };

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-show';
  const host = el('div', 'host', raccoon(), stage);
  const order = el('div', 'order', '', stage);
  const ringBox = el('div', 'ringbox', `<svg viewBox="0 0 120 120" class="ring"><circle cx="60" cy="60" r="54" class="track"/><circle cx="60" cy="60" r="54" class="left" pathLength="100"/></svg><div class="handslot"></div>`, stage);
  const slot = ringBox.querySelector('.handslot'), left = ringBox.querySelector('.left');
  const mark = el('div', 'mark', '', stage);
  let shownQ = -1;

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
      left.style.strokeDashoffset = 100 - f * 100;
      left.classList.toggle('hurry', f < 0.35);
      ringBox.classList.toggle('dim', g.phase !== 'ask');
    },
    on(e) {
      if (e.k === 'right') { mark.className = 'mark ok'; mark.textContent = '○'; ctx.sound('right'); }
      if (e.k === 'wrong') {
        mark.className = 'mark no'; mark.textContent = '✕'; ctx.sound('wrong'); ctx.buzz(60);
        minus(stage, 80, 40);
        host.innerHTML = raccoon().replace('</svg>', tongueOut + '</svg>');
        setTimeout(() => { host.innerHTML = raccoon(); }, 600);
      }
      if (e.k === 'timeout') { mark.className = 'mark late'; mark.textContent = 'TIME!'; ctx.sound('miss'); }
    },
    pad: () => [{ label: '가위', icon: 'scissors' }, { label: '바위', icon: 'rock' }, { label: '보', icon: 'paper' }],
    lcd: (t) => ({ time: Math.max(0, g.p.T - t) }),
    prog: () => g.count,
  };
}
