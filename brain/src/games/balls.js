// 숫자 · 빨간 공 파란 공: balls burst out of a funnel, run down a glass tube and pile up in a clear jar.
// The jar is frosted glass: inside it a ball is only a grey blur, so colours can be counted only in the tube.
// When the last one lands a cover drops over the jar: which colour went in more often (or as many)?
// After the answer the cover lifts, the frost clears and both counts show, so the gap can be checked.
import { h, btn } from '../ui.js';
import { int, pick } from '../rand.js';

// Scene in a 200×300 view box: funnel at the top, tube down the middle, jar at the bottom.
const O = '#2a1d48';
const R = 10; // ball radius
const ROWS = [7, 6, 7, 6]; // hex-packed rows in the jar, bottom first (26 places ≥ 24 balls)
const FLOOR = 273; // centre of the bottom row
const COLOR = { r: ['#ec4a32', '#b52f22'], b: ['#3a6fe0', '#23489e'] };

export function make(level, rng) {
  const total = Math.min(24, 6 + 2 * level);
  const same = rng() < 0.2;
  const diff = same ? 0 : pick(rng, [1, 1, 2, 2, 3].map((d) => Math.max(1, d - (level > 6 ? 1 : 0)))) * pick(rng, [1, -1]);
  let red = (total + diff) / 2;
  if (!Number.isInteger(red)) red = (total + 1 + diff) / 2; // odd totals: one more ball
  const blue = red - diff;
  const seq = Array.from({ length: red + blue }, (_, i) => (i < red ? 'r' : 'b'));
  for (let i = seq.length - 1; i > 0; i--) { const j = int(rng, 0, i); [seq[i], seq[j]] = [seq[j], seq[i]]; }
  // Where each ball comes to rest: rows fill from the bottom, places within a row in random order.
  const slots = [];
  ROWS.forEach((n, row) => {
    const xs = Array.from({ length: n }, (_, c) => 100 + (c - (n - 1) / 2) * 2 * R);
    for (let i = xs.length - 1; i > 0; i--) { const j = int(rng, 0, i); [xs[i], xs[j]] = [xs[j], xs[i]]; }
    for (const x of xs) slots.push([x, FLOOR - row * R * Math.sqrt(3)]);
  });
  return { seq, red, blue, slots: slots.slice(0, seq.length), answer: red > blue ? 'r' : blue > red ? 'b' : '=', gap: Math.max(140, 480 - 34 * level) };
}

const ball = (c, x = 0, y = 0, r = R) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${COLOR[c][0]}" stroke="${O}" stroke-width="${r / 4}"/>
  <path d="M${-r * 0.62} ${r * 0.38}a${r * 0.72} ${r * 0.72} 0 0 0 ${r * 1.24} 0" fill="none" stroke="${COLOR[c][1]}" stroke-width="${r / 4.5}" stroke-linecap="round"/>
  <ellipse cx="${-r * 0.34}" cy="${-r * 0.36}" rx="${r * 0.26}" ry="${r * 0.4}" fill="#fff" opacity=".6" transform="rotate(40 ${-r * 0.34} ${-r * 0.36})"/></g>`;

const JAR = 'M22 190q0-18 18-18h120q18 0 18 18v78q0 18-18 18H40q-18 0-18-18z';
const SCENE = `<svg class="rig" viewBox="0 0 200 300">
  <defs><filter id="balls-frost" x="-60%" y="-60%" width="220%" height="220%"><feFlood flood-color="#4b4677"/>
    <feComposite in2="SourceAlpha" operator="in"/><feGaussianBlur stdDeviation="2.6"/></filter></defs>
  <path d="${JAR}" fill="#fff" opacity=".09"/>
  <path d="M34 196v70" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".18"/>
  <g class="balls"></g>
  <path class="frost" d="${JAR}" fill="#dfe6ff" opacity=".22"/>
  <path d="${JAR}" fill="none" stroke="${O}" stroke-width="4"/>
  <path d="M164 200v40" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".35"/>
  <rect x="16" y="164" width="168" height="14" rx="7" fill="#c9c2e3" stroke="${O}" stroke-width="4"/>
  <rect x="86" y="38" width="28" height="146" fill="#fff" opacity=".12"/>
  <path d="M92 48v126" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".4"/>
  <path d="M86 38v146M114 38v146" stroke="${O}" stroke-width="4"/>
  <path d="M48 4h104q9 0 4 8l-32 22v8H76v-8L44 12q-5-8 4-8z" fill="#e9e4f7" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
  <ellipse cx="100" cy="10" rx="44" ry="3.5" fill="${O}" opacity=".85"/>
  <path d="M60 18l22 15" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
  <rect x="74" y="34" width="52" height="10" rx="4" fill="#c9c2e3" stroke="${O}" stroke-width="4"/>
  <g class="cover"><path d="M14 176q0-14 14-14h144q14 0 14 14v98q0 18-18 18H32q-18 0-18-18z" fill="#2f3d7a" stroke="${O}" stroke-width="4"/>
    <path d="M28 176h144" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".2"/>
    <text x="100" y="250" text-anchor="middle" font-family="G, sans-serif" font-size="58" fill="#ffe14d" stroke="${O}" stroke-width="3" paint-order="stroke">?</text></g>
  <g class="tally"></g>
</svg>`;

const chip = (c, n, x, win) => `<g class="chip${win ? ' win' : ''}"><rect x="${x}" y="92" width="72" height="40" rx="20" fill="${win ? '#ffe14d' : '#fdf8ec'}" stroke="${O}" stroke-width="4"/>
  ${ball(c, x + 21, 112, 11)}<text x="${x + 50}" y="123" text-anchor="middle" font-family="G, sans-serif" font-size="30" fill="${O}">${n}</text></g>`;

export default {
  id: 'balls', cat: 'number', name: '빨간 공 파란 공', who: 'cat',
  thumb: `<svg viewBox="0 0 100 100"><path d="M18 62q0-8 8-8h48q8 0 8 8v24q0 8-8 8H26q-8 0-8-8z" fill="#e6f0ff" stroke="${O}" stroke-width="4"/>
    ${ball('r', 33, 83, 9)}${ball('b', 51, 83, 9)}${ball('r', 69, 83, 9)}${ball('b', 42, 68, 9)}
    <rect x="42" y="24" width="16" height="34" fill="#e6f0ff" stroke="${O}" stroke-width="4"/>${ball('r', 50, 42, 6)}
    <rect x="12" y="50" width="76" height="9" rx="4.5" fill="#c9c2e3" stroke="${O}" stroke-width="4"/>
    <path d="M24 6h52q6 0 2 5L60 26H40L22 11q-4-5 2-5z" fill="#e9e4f7" stroke="${O}" stroke-width="4" stroke-linejoin="round"/></svg>`,
  desc: '쏟아지는 공을 세어 어느 색이 많은지 맞히기',
  line: '빨간 공과 파란 공,<br>어느 쪽이 더 많을까?', hint: '통 안은 흐려요. 관을 지날 때 세요',
  round(r) {
    const m = make(r.level, r.rng);
    const stage = h('div.pour', { html: SCENE });
    const svg = stage.firstElementChild, pile = svg.querySelector('.balls');
    r.stage.append(h('div.q', {}, '어느 색이 더 많을까?'), stage);

    r.pad.className = 'pad grid3';
    const keys = [['r', '빨강'], ['=', '같다'], ['b', '파랑']];
    const pads = keys.map(([k, label]) => btn(k === '=' ? label : `<i class="dot ${k}"></i>${label}`, () => answer(k), `ans-${k === '=' ? 'eq' : k}`));
    pads.forEach((b) => { b.disabled = true; r.pad.append(b); });

    let i = 0;
    const drop = () => {
      const [x, y] = m.slots[i];
      pile.insertAdjacentHTML('beforeend', ball(m.seq[i]));
      const el = pile.lastElementChild;
      const t = 560 + (y - 180); // the higher the pile, the sooner it lands
      el.animate([
        { transform: 'translate(100px, 22px)', easing: 'cubic-bezier(.45, 0, .9, .6)' },
        { transform: 'translate(100px, 182px)', offset: 0.62, easing: 'cubic-bezier(.2, .6, .5, 1)' },
        { transform: `translate(${x}px, ${y}px)`, offset: 0.86, easing: 'ease-out' },
        { transform: `translate(${x}px, ${y - 4}px)`, offset: 0.93, easing: 'ease-in' },
        { transform: `translate(${x}px, ${y}px)` },
      ], { duration: t, fill: 'forwards' });
      r.after(t * 0.6, () => el.classList.add('in')); // past the tube: behind the frosted glass
      if (++i < m.seq.length) r.after(m.gap, drop);
      else r.after(t + 60, ask);
    };
    const ask = () => {
      svg.classList.add('shut');
      pads.forEach((b) => { b.disabled = false; b.classList.add('wake'); });
    };
    const answer = (k) => {
      if (!r.live) return;
      pads.forEach((b) => { b.disabled = true; });
      pads[keys.findIndex(([key]) => key === m.answer)].classList.add('hit');
      svg.querySelector('.tally').innerHTML = chip('r', m.red, 10, m.answer !== 'b') + chip('b', m.blue, 118, m.answer !== 'r');
      svg.classList.add('open');
      if (k !== m.answer) stage.classList.add('shake');
      r.after(800, () => (k === m.answer ? r.right() : r.wrong())); // let the counts be seen first
    };
    r.after(300, drop);
  },
};
