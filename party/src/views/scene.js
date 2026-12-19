// Stage backdrops in the mock-up's look: the lighting truss (cut from the mock-up, img/truss.webp) with
// light beams from its lamps, a themed back wall, a perspective runway and the crowd. Built once per
// stage; everything that moves is a CSS transform/opacity animation, so nothing here costs layout.
import { canopy, crowd, runway, sparkles } from '../art.js';
import { el } from './fx.js';

// Lamp positions in the truss picture (% of width) and the angle that aims each beam at the stage.
const LAMPS = [[6.2, -30, '#fff1c2'], [19.2, -19, '#bfe4ff'], [31.7, -10, '#e6b8ff'], [39.3, -4, '#fff1c2'], [60.2, 4, '#fff1c2'], [68, 10, '#e6b8ff'], [80.6, 19, '#bfe4ff'], [93.4, 30, '#fff1c2']];

// Circus pennant garlands (two swags across the tent) and props: star balloons and drum pedestals.
const PENN = ['#ff3a4e', '#ffd21a', '#2f8bff', '#2bd34a', '#ff7ac0'];
function bunting() {
  let h = '';
  for (const [x0, x1, y, sag] of [[-2, 52, 6, 16], [48, 102, 6, 16]]) {
    h += `<path d="M${x0} ${y}Q${(x0 + x1) / 2} ${y + sag * 2} ${x1} ${y}" fill="none" stroke="#3a1a10" stroke-width=".7"/>`;
    for (let k = 1; k < 9; k++) {
      const u = k / 9, x = x0 + (x1 - x0) * u, yy = y + sag * 4 * u * (1 - u);
      h += `<path d="M${(x - 2.4).toFixed(1)} ${yy.toFixed(1)}h4.8l-2.4 6z" fill="${PENN[k % 5]}" stroke="#3a1a10" stroke-width=".5"/>`;
    }
  }
  return `<svg viewBox="0 0 100 40" preserveAspectRatio="none">${h}</svg>`;
}
const DRUM = (c) => `<svg viewBox="0 0 60 50"><ellipse cx="30" cy="40" rx="27" ry="8" fill="#3a1a10"/><path d="M3 14v24a27 8 0 0 0 54 0V14z" fill="${c}" stroke="#3a1a10" stroke-width="2.4"/><path d="M3 22h54M3 30h54" stroke="#ffd21a" stroke-width="3"/><path d="M10 18l8 18M22 18l8 18M34 18l8 18M46 18l8 18" stroke="#fff6" stroke-width="2"/><ellipse cx="30" cy="14" rx="27" ry="8" fill="#ffe9c8" stroke="#3a1a10" stroke-width="2.4"/></svg>`;
const BALLOON = (c) => `<svg viewBox="0 0 40 70"><path d="M20 44q-3 10 2 24" fill="none" stroke="#fff8" stroke-width="1.5"/><path d="M20 2l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="${c}" stroke="#3a1a10" stroke-width="2"/><path d="M14 12l3-4" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".6"/></svg>`;

const THEMES = {
  concert: { crowd: 'stick', runway: true, screens: true },
  photo: { crowd: 'cam', sides: true, runway: true, screens: true, words: true },
  show: { crowd: 'mix', runway: true, led: true },
  gym: { tent: true, crowd: 'stick', sides: true, bunting: true, circus: true },
  aqua: { crowd: 'stick', bubbles: true, weed: true },
  orchard: { canopy: true },
  clock: { crowd: 'stick', curtain: true, dial: true },
  list: { screens: true },
};

// still: no looping motion (마음 시계 must show nothing that repeats while the digits are hidden).
export function scene(stage, theme, { still = false, seed = 11, crowdKind } = {}) {
  const T = THEMES[theme];
  let h = '<i class="bd-wall"></i>';
  if (T.tent) h += '<i class="bd-tent"></i>';
  if (T.bunting) h += `<i class="bd-bunting">${bunting()}</i>`;
  if (T.circus) h += `<i class="bd-balloon b1">${BALLOON('#ffd21a')}</i><i class="bd-balloon b2">${BALLOON('#ff5a8a')}</i><i class="bd-drum l">${DRUM('#e8323e')}</i><i class="bd-drum r">${DRUM('#2f6bff')}</i>`;
  if (T.curtain) h += '<i class="bd-curtain l"></i><i class="bd-curtain r"></i>';
  if (T.dial) h += '<i class="bd-dial"></i>';
  if (T.screens) h += '<i class="bd-screen l"></i><i class="bd-screen r"></i>';
  if (T.led) h += '<i class="bd-led"></i>';
  if (T.bubbles) h += [0, 1, 2, 3, 4, 5, 6].map((k) => `<i class="bd-bub b${k}"></i>`).join('');
  if (T.weed) h += '<i class="bd-weed l"></i><i class="bd-weed r"></i>';
  if (T.runway) h += `<i class="bd-runway">${runway()}</i>`;
  h += '<i class="bd-cone"></i>';
  h += LAMPS.map(([x, a, c], i) => `<i class="bd-beam" style="left:${x}%;--bc:${c};--a0:${a - 4}deg;--a1:${a + 4}deg;animation-duration:${(3.6 + (i % 4) * 0.7).toFixed(1)}s;animation-delay:${(-i * 1.1).toFixed(1)}s"></i>`).join('');
  if (T.canopy) h += `<i class="bd-canopy">${canopy()}</i>`;
  h += '<i class="bd-truss"></i>';
  if (T.words) h += ['FLASH!', 'FLASH!', 'CLICK!', 'CLICK!'].map((t, i) => `<i class="bd-word w${i + 1}" data-t="${t}">${t}</i>`).join('');
  if (T.sides) h += `<i class="bd-crowd side l">${crowd(T.crowd, seed, 'slice')}</i><i class="bd-crowd side r">${crowd(T.crowd, seed + 6, 'slice')}</i>`;
  else if (T.crowd) h += `<i class="bd-crowd">${crowd(crowdKind ?? T.crowd, seed)}</i>`;
  h += sparkles(9, seed + 2, [4, 12, 96, 60]);
  const bd = el('div', `bd bd-${theme}${still ? ' still' : ''}`, h);
  stage.prepend(bd);
  return bd;
}
