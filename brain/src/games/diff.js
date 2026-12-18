// 지각 · 틀린 곳 찾기: two pictures, one above the other; tap every place where they differ.
import { h, onTap } from '../ui.js';
import { sprite, THINGS, ANIMALS } from '../art.js';
import { int, pick, sample } from '../rand.js';

const ALL = [...THINGS, ...ANIMALS];

// A scene is a grid of cells holding a sprite id or null. Picture B changes `diffs` cells.
export function make(level, rng) {
  const cols = level < 5 ? 4 : 5, rows = level < 5 ? 3 : 4, n = cols * rows;
  const a = Array.from({ length: n }, () => (rng() < 0.75 ? pick(rng, ALL) : null));
  const diffs = sample(rng, a.map((_, i) => i), Math.min(5, 2 + Math.floor(level / 3)));
  const b = [...a];
  for (const i of diffs) b[i] = a[i] && rng() < 0.3 ? null : pick(rng, ALL.filter((id) => id !== a[i]));
  const jitter = a.map(() => [int(rng, -6, 6), int(rng, -5, 5)]);
  return { cols, rows, a, b, diffs, jitter };
}

export default {
  id: 'diff', cat: 'perception', name: '틀린 곳 찾기', who: 'cat',
  thumb: sprite('fox'),
  desc: '위아래 그림에서 다른 곳을 모두 찾기',
  line: '위아래 그림에서<br>다른 곳을 찾아 톡!', hint: '어느 그림을 눌러도 돼요',
  round(r) {
    const m = make(r.level, r.rng);
    const ch = Math.floor((r.stage.clientHeight - 80) / (2 * m.rows)), cw = Math.floor((r.stage.clientWidth - 24) / m.cols);
    const cs = Math.min(ch, cw, 64), sz = Math.floor(cs * 0.72);
    const left = h('div.q', {});
    let found = 0;
    const count = () => { left.innerHTML = `다른 곳 <b>${m.diffs.length - found}</b>개 남음`; };
    count();
    const pics = [m.a, m.b].map((scene) => h('div.scene.px', { style: { gridTemplateColumns: `repeat(${m.cols}, ${cs}px)`, gridAutoRows: `${cs}px` } },
      scene.map((id, i) => h('div.spot', { style: { transform: `translate(${m.jitter[i][0]}%, ${m.jitter[i][1]}%)` }, html: id ? sprite(id, sz) : '' }))));
    pics.forEach((pic) => pic.querySelectorAll('.spot').forEach((el, i) => onTap(el, () => {
      if (!r.live || el.classList.contains('found')) return;
      if (!m.diffs.includes(i)) { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); return r.miss(); }
      pics.forEach((p) => p.children[i].classList.add('found'));
      found++;
      count();
      r.hit(0.5);
      if (found === m.diffs.length) r.after(350, () => r.next());
    })));
    r.stage.append(left, pics[0], pics[1]);
  },
};
