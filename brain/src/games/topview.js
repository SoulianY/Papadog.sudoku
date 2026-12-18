// 지각 · 위에서 보기: look at a block model and pick what it looks like from straight above.
import { h, btn, frag } from '../ui.js';
import { blocks, topView, rotate } from '../iso.js';
import { int, shuffle } from '../rand.js';

const occ = (m) => m.map((row) => row.map((v) => (v ? 1 : 0)));
const transpose = (m) => m[0].map((_, x) => m.map((row) => row[x]));

export function make(level, rng) {
  const n = level < 4 ? 3 : 4, max = level < 3 ? 2 : 3;
  for (;;) {
    const map = Array.from({ length: n }, () => Array.from({ length: n }, () => (rng() < 0.6 ? int(rng, 1, max) : 0)));
    const answer = occ(map), filled = answer.flat().filter(Boolean).length;
    if (filled < 3 || filled > n * n - 2) continue;
    const choices = [answer];
    const add = (c) => { if (c.flat().some(Boolean) && !choices.some((d) => d.join('|') === c.join('|'))) choices.push(c); };
    add(transpose(answer));
    add(rotate(rotate(answer)));
    for (let t = 0; choices.length < 4 && t < 40; t++) {
      const c = answer.map((row) => [...row]);
      const y = int(rng, 0, n - 1), x = int(rng, 0, n - 1);
      c[y][x] ^= 1;
      add(c);
    }
    if (choices.length === 4) return { map, answer, choices: shuffle(rng, choices) };
  }
}

export default {
  id: 'topview', cat: 'perception', name: '위에서 보기', who: 'raccoon',
  thumb: blocks([[1, 2], [0, 1]], { size: 10 }),
  desc: '블록을 위에서 내려다본 모습 고르기',
  line: '블록을 위에서 보면<br>어떤 모양일까?', hint: '뒤에 숨은 블록도 있어요',
  round(r) {
    const m = make(r.level, r.rng);
    r.stage.append(h('div.q', { html: '<b>위에서</b> 본 모습은?' }), h('div.isobox', {}, frag(blocks(m.map, { size: 28 }))));
    r.pad.className = 'pad grid2';
    for (const c of m.choices) r.pad.append(btn(topView(c, { size: 13 }), () => (c === m.answer ? r.right() : r.wrong()), 'view'));
  },
};
