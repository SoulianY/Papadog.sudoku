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

// Tap areas: each cell is a square of cs px, moved with its jitter, holding its picture (a square of
// picSize(cs) px in the middle). A tap on a picture is that cell: right if it is a difference, wrong if not.
// Off every picture (background and gaps) a tap takes the difference whose cell reaches it: PAD px beyond
// the cell — further on small cells, so every area is at least MIN px across — but never onto another picture.
export const PAD = 6, MIN = 48;
export const reach = (cs) => Math.max(PAD, (MIN - cs) / 2);
export const picSize = (cs) => Math.floor(cs * 0.72);
export function cellBox(m, i, cs) {
  const x = (i % m.cols) * cs + (m.jitter[i][0] * cs) / 100, y = Math.floor(i / m.cols) * cs + (m.jitter[i][1] * cs) / 100;
  return [x, y, x + cs, y + cs];
}
export function picBox(m, i, cs) {
  const [l, t, r, b] = cellBox(m, i, cs), o = (cs - picSize(cs)) / 2;
  return [l + o, t + o, r - o, b - o];
}
const hasPic = (m, i) => m.diffs.includes(i) || m.a[i] != null || m.b[i] != null;
// The difference a tap at (x, y) px from the grid's top-left lands on; -1 for a wrong tap.
// On a picture: that cell. Off pictures: a difference whose area holds it, unfound ones first,
// then the one it is most inside, then the nearest centre.
export function hitAt(m, x, y, cs, found = new Set()) {
  for (let i = 0; i < m.a.length; i++) {
    if (!hasPic(m, i)) continue;
    const [l, t, r, b] = picBox(m, i, cs);
    if (x >= l && x <= r && y >= t && y <= b) return m.diffs.includes(i) ? i : -1;
  }
  const pad = reach(cs);
  let best = -1, key = Infinity;
  for (const i of m.diffs) {
    const [l, t, r, b] = cellBox(m, i, cs);
    const out = Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - b));
    if (out > pad) continue;
    const k = (found.has(i) ? 1e6 : 0) + out * 1000 + Math.hypot((l + r) / 2 - x, (t + b) / 2 - y);
    if (k < key) { key = k; best = i; }
  }
  return best;
}

export default {
  id: 'diff', cat: 'perception', name: '틀린 곳 찾기', who: 'cat',
  thumb: sprite('fox'),
  desc: '위아래 그림에서 다른 곳을 모두 찾기',
  line: '위아래 그림에서<br>다른 곳을 찾아 톡!', hint: '어느 그림을 눌러도 돼요',
  round(r) {
    const m = make(r.level, r.rng);
    const ch = Math.floor((r.stage.clientHeight - 80) / (2 * m.rows)), cw = Math.floor((r.stage.clientWidth - 24) / m.cols);
    const cs = Math.min(ch, cw, 64), sz = picSize(cs);
    const left = h('div.q', {});
    const found = new Set();
    const count = () => { left.innerHTML = `다른 곳 <b>${m.diffs.length - found.size}</b>개 남음`; };
    count();
    const pics = [m.a, m.b].map((scene) => h('div.scene', { style: { gridTemplateColumns: `repeat(${m.cols}, ${cs}px)`, gridAutoRows: `${cs}px` } },
      scene.map((id, i) => h('div.spot', { style: { transform: `translate(${m.jitter[i][0]}%, ${m.jitter[i][1]}%)` }, html: id ? sprite(id, sz) : '' }))));
    pics.forEach((pic) => onTap(pic, (e) => {
      if (!r.live) return;
      const box = pic.getBoundingClientRect(), cst = getComputedStyle(pic);
      const i = hitAt(m, e.clientX - box.left - parseFloat(cst.paddingLeft), e.clientY - box.top - parseFloat(cst.paddingTop), cs, found);
      if (i >= 0 && found.has(i)) return;
      if (i < 0) {
        const el = e.target.closest('.spot');
        if (el) { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); }
        return r.miss();
      }
      found.add(i);
      pics.forEach((p) => p.children[i].classList.add('found'));
      count();
      r.hit(0.5);
      if (found.size === m.diffs.length) r.after(350, () => r.next());
    }));
    r.stage.append(left, pics[0], pics[1]);
  },
};
