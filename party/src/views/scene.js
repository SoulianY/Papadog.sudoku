// Stage backdrops in the mock-up's look: the lighting truss (cut from the mock-up, img/truss.webp) with
// light beams from its lamps, a themed back wall, a perspective runway and the crowd. Built once per
// stage; everything that moves is a CSS transform/opacity animation, so nothing here costs layout.
import { canopy, crowd, runway, sparkles } from '../art.js';
import { el } from './fx.js';

// Lamp positions in the truss picture (% of width) and the angle that aims each beam at the stage.
const LAMPS = [[6.2, -30, '#fff1c2'], [19.2, -19, '#bfe4ff'], [31.7, -10, '#e6b8ff'], [39.3, -4, '#fff1c2'], [60.2, 4, '#fff1c2'], [68, 10, '#e6b8ff'], [80.6, 19, '#bfe4ff'], [93.4, 30, '#fff1c2']];

const THEMES = {
  concert: { crowd: 'stick', runway: true, screens: true },
  photo: { crowd: 'cam', sides: true, runway: true, screens: true, words: true },
  show: { crowd: 'mix', runway: true, led: true },
  gym: { tent: true },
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
