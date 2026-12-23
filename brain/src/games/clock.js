// 숫자 · 시계 셈: the clock shows a time; turn its hands to the time some minutes later (or earlier),
// by dragging the face or the dial under it (one turn = one hour, one notch = 5 minutes), then press 확인.
import { h, btn, frag, tone } from '../ui.js';
import { int } from '../rand.js';

const O = '#2a1d48';
export const mod = (t) => ((t % 720) + 720) % 720;

export function make(level, rng) {
  const start = int(rng, 0, 143) * 5; // minutes after 12:00, 12-hour face
  const delta = int(rng, 2, level < 3 ? 6 : level < 6 ? 18 : 36) * 5;
  const back = level >= 6 && rng() < 0.4;
  return { start, delta, back, answer: mod(start + (back ? -delta : delta)) };
}

// Signed turn from angle a to angle b (degrees), the short way round: (-180, 180].
export const swing = (a, b) => { const d = (((b - a) % 360) + 540) % 360 - 180; return d === -180 ? 180 : d; };

// Hands for time t (minutes, not wrapped, so a turn past 12 keeps animating forward).
const rot = (deg) => `style="transform:rotate(${deg}deg)"`;
const hands = (t, cls = '') => `<g class="clock-hh ${cls}" ${rot(t / 2)}><line y1="4" y2="-19" stroke="${O}" stroke-width="7" stroke-linecap="round"/></g>
  <g class="clock-mh ${cls}" ${rot(t * 6)}><line y1="5" y2="-31" stroke="${O}" stroke-width="6.5" stroke-linecap="round"/><line y1="3" y2="-29" stroke="#ec4a32" stroke-width="3" stroke-linecap="round"/></g>`;

// A vector clock face (view box centred on 0,0). `extra` goes under the hands.
export function face(t, extra = '') {
  const at = (i, r) => { const a = (i * Math.PI) / 30; return [Math.sin(a) * r, -Math.cos(a) * r].map((v) => +v.toFixed(2)); };
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const big = i % 5 === 0, [x1, y1] = at(i, big ? 31.5 : 34.5), [x2, y2] = at(i, 37);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${O}" stroke-width="${big ? 2.6 : 1}" stroke-linecap="round"${big ? '' : ' opacity=".45"'}/>`;
  }).join('');
  const nums = [12, 3, 6, 9].map((n, i) => { const [x, y] = at(i * 15, 24); return `<text x="${x}" y="${y + 4.2}">${n}</text>`; }).join('');
  return `<svg viewBox="-50 -50 100 100" width="100%" height="100%">
    <circle r="46" fill="#3a6fe0" stroke="${O}" stroke-width="4"/>
    <path d="M-38-14A40 40 0 0 1 14-38" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".4"/>
    <circle r="39.5" fill="#fffaf0" stroke="${O}" stroke-width="2.5"/>
    ${ticks}<g font-family="G" font-weight="700" font-size="12" fill="${O}" text-anchor="middle">${nums}</g>
    ${extra}${hands(t)}<circle r="4.2" fill="${O}"/><circle r="1.6" fill="#ffe14d"/></svg>`;
}

// The swept minutes from a to b as a pie slice (a full disc past an hour).
function sweep(a, b) {
  const d = b - a, r = 37;
  if (!d) return '';
  if (Math.abs(d) >= 60) return `<circle r="${r}"/>`;
  const p = (t) => `${(Math.sin((t * Math.PI) / 30) * r).toFixed(2)} ${(-Math.cos((t * Math.PI) / 30) * r).toFixed(2)}`;
  return `<path d="M0 0L${p(a)}A${r} ${r} 0 ${Math.abs(d) > 30 ? 1 : 0} ${d > 0 ? 1 : 0} ${p(b)}z"/>`;
}

const DIAL = `<svg viewBox="-50 -50 100 100" width="100%" height="100%">
  <circle r="47" fill="#1d3f8f" stroke="${O}" stroke-width="3"/>
  <g class="clock-knob">
    <circle r="41" fill="#3a6fe0" stroke="${O}" stroke-width="3"/>
    ${Array.from({ length: 12 }, (_, i) => `<circle cx="${(Math.sin((i * Math.PI) / 6) * 34).toFixed(2)}" cy="${(-Math.cos((i * Math.PI) / 6) * 34).toFixed(2)}" r="2.2" fill="#9fc0ff"/>`).join('')}
    <circle cy="-24" r="7.5" fill="#1d3f8f" stroke="${O}" stroke-width="2.5"/><circle cy="-25.5" r="3" fill="#fff" opacity=".35"/>
  </g>
  <circle r="15" fill="#fffaf0" stroke="${O}" stroke-width="2.5"/>
  <path d="M-3.5 6.06A7 7 0 1 1 5.2 3" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M9.2 5.2L3.2 1.7 3.8 8.6z" fill="${O}" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/>
</svg>`;

export default {
  id: 'clock', cat: 'number', name: '시계 셈', who: 'raccoon',
  thumb: face(130, `<path d="M0 0L0-37A37 37 0 0 1 32.04 -18.5z" fill="#ffe14d" opacity=".55"/>`),
  desc: '몇 분 뒤(앞)의 시각으로 시계 바늘 돌리기',
  line: '시계를 보고 시간을 더해 봐!<br>바늘을 돌려 그 시각에 맞춰!', hint: '다이얼 한 바퀴가 1시간, 한 칸이 5분이에요',
  round(r) {
    const m = make(r.level, r.rng);
    const d = m.delta >= 60 ? `${Math.floor(m.delta / 60)}시간${m.delta % 60 ? ` ${m.delta % 60}분` : ''}` : `${m.delta}분`;
    let t = m.start; // the time the hands show; unwrapped so it can run past 12 either way
    const box = h('div.clockbox', {}, frag(face(t, `<g class="clock-sweep"></g>${hands(t, 'clock-ghost')}`)));
    const dial = h('div.clock-dial', {}, frag(DIAL));
    const [hh, mh] = [box.querySelector('.clock-hh:not(.clock-ghost)'), box.querySelector('.clock-mh:not(.clock-ghost)')];
    const knob = dial.querySelector('.clock-knob'), fan = box.querySelector('.clock-sweep');
    const show = () => {
      hh.style.transform = `rotate(${t / 2}deg)`;
      mh.style.transform = `rotate(${t * 6}deg)`;
      knob.style.transform = `rotate(${(t - m.start) * 6}deg)`;
      fan.innerHTML = sweep(m.start, t);
      fan.classList.toggle('clock-back', t < m.start);
    };
    const set = (next) => {
      if (next === t || !r.live) return;
      const hour = Math.floor(next / 60) !== Math.floor(t / 60);
      t = next;
      show();
      tone(hour ? 1180 : mod(t) % 10 ? 760 : 880, 28);
      navigator.vibrate?.(hour ? 14 : 5);
    };

    // Turning: the finger's angle around the element's centre, summed the short way each move.
    // On the face the minute hand jumps to the finger first; the dial only turns from where it is.
    const turnable = (el, grab) => {
      let drag = null;
      const angle = (e) => {
        const b = el.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
        return Math.hypot(x, y) < b.width * 0.08 ? null : (Math.atan2(x, -y) * 180) / Math.PI;
      };
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const a = angle(e);
        if (a == null || !r.live) return;
        try { el.setPointerCapture(e.pointerId); } catch {}
        drag = { id: e.pointerId, a, t0: t, sum: grab ? swing(t * 6, a) : 0 };
        el.classList.add('clock-held');
        if (grab) set(t + Math.round(drag.sum / 30) * 5);
      });
      el.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const a = angle(e);
        if (a == null) return;
        drag.sum += swing(drag.a, a);
        drag.a = a;
        set(drag.t0 + Math.round(drag.sum / 30) * 5);
      });
      const up = (e) => { if (drag && e.pointerId === drag.id) { drag = null; el.classList.remove('clock-held'); } };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    };
    turnable(box, true);
    turnable(dial, false);

    const ok = btn('확인', () => {
      if (!r.live) return;
      const right = mod(t) === m.answer;
      box.classList.add(right ? 'clock-ok' : 'clock-no');
      if (right) {
        box.append(...Array.from({ length: 10 }, (_, i) => h('i.clock-spark', { style: { '--a': `${i * 36 + 18}deg` } })));
        tone(1320, 120);
        r.right();
      } else {
        // Show where the hands should have gone while the next question loads.
        const svg = box.querySelector('svg'), goal = m.start + (m.back ? -m.delta : m.delta);
        svg.insertAdjacentHTML('beforeend', `<g class="clock-goal">${hands(t, 'clock-fix')}</g>`);
        requestAnimationFrame(() => svg.querySelectorAll('.clock-fix').forEach((g, i) => { g.style.transform = `rotate(${i ? goal * 6 : goal / 2}deg)`; }));
        tone(196, 220);
        r.wrong();
      }
    }, 'clock-go');

    r.stage.append(h('div.q', { html: `<b>${d} ${m.back ? '전' : '후'}</b> 시각으로 돌려!` }), box);
    r.pad.className = 'pad clockpad';
    r.pad.append(dial, ok);
  },
};
