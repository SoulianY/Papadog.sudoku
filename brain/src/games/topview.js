// 지각 · 위에서 보기: look at a block model and pick what it looks like from the marked side —
// straight above, the front or the side. An arrow on the model shows where you look from.
import { h, btn, frag } from '../ui.js';
import { blocks, rotate } from '../iso.js';
import { int, pick, shuffle } from '../rand.js';

const INK = '#2a1d48';
// The block faces each viewer sees: top from above, the left wall from the front, the right wall from the side.
const FACE = { top: '#ff9a7a', front: '#ec4a32', side: '#a92c1a' };
const WORD = { top: '위', front: '앞', side: '옆' };

const transpose = (m) => m[0].map((_, x) => m.map((row) => row[x]));

// What the model looks like from a side. In the iso picture x runs down-right and y down-left.
// Above: which ground tiles hold a block (same diamond layout as the picture).
// Front (looking at the down-left wall, along -y): column heights for x = 0… left to right.
// Side (looking at the down-right wall, along -x): column heights for y = n-1… down to 0.
export function view(map, dir) {
  if (dir === 'top') return map.map((row) => row.map((v) => (v ? 1 : 0)));
  if (dir === 'front') return map[0].map((_, x) => Math.max(...map.map((row) => row[x])));
  return map.map((row) => Math.max(...row)).reverse();
}

// A model is fair only if the picture tells its whole shape: no column's top cube (or, on an empty
// tile, a cube that could stand there) may be covered. In the iso picture the cube at (x+t, y+t, z+t)
// covers (x, y, z) exactly; the two stacks just in front, at (x+1, y) and (x, y+1) and their diagonals,
// cover it together.
export function hidden(map) {
  const n = map.length, H = (x, y) => (x < n && y < n ? map[y][x] : 0);
  const any = (f) => { for (let t = 0; t < n; t++) if (f(t)) return true; return false; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const L = Math.max(1, map[y][x]);
    if (any((t) => t > 0 && H(x + t, y + t) >= L + t)) return true;
    if (any((t) => H(x + 1 + t, y + t) >= L + 1 + t) && any((t) => H(x + t, y + 1 + t) >= L + 1 + t)) return true;
  }
  return false;
}

export function make(level, rng) {
  const n = level < 4 ? 3 : 4, max = level < 3 ? 2 : 3;
  const dir = level < 2 ? 'top' : pick(rng, ['top', 'front', 'side']);
  for (;;) {
    const map = Array.from({ length: n }, () => Array.from({ length: n }, () => (rng() < 0.6 ? int(rng, 1, max) : 0)));
    const filled = map.flat().filter(Boolean).length;
    if (filled < 3 || filled > n * n - 2 || hidden(map)) continue;
    const answer = view(map, dir);
    const choices = [answer];
    const key = (c) => JSON.stringify(c);
    const add = (c) => { if (c.flat().some(Boolean) && !choices.some((d) => key(d) === key(c))) choices.push(c); };
    if (dir === 'top') {
      add(transpose(answer));
      add(rotate(rotate(answer)));
    } else {
      // The look from the other wall, and both mirrored: the usual mix-ups.
      const other = view(map, dir === 'front' ? 'side' : 'front');
      add(other);
      add([...answer].reverse());
      add([...other].reverse());
    }
    for (let t = 0; choices.length < 4 && t < 60; t++) {
      if (dir === 'top') {
        const c = answer.map((row) => [...row]);
        c[int(rng, 0, n - 1)][int(rng, 0, n - 1)] ^= 1;
        add(c);
      } else {
        const c = [...answer];
        c[int(rng, 0, n - 1)] = int(rng, 0, max);
        add(c);
      }
    }
    if (choices.length >= 4) return { map, dir, answer, choices: shuffle(rng, choices.slice(0, 4)), max };
  }
}

// ── drawing ────────────────────────────────────────────────────────────────────────────────

const pts = (p) => p.map(([x, y]) => `${+x.toFixed(1)},${+y.toFixed(1)}`).join(' ');

// The model with an arrow and a badge (위/앞/옆) showing where it is looked at from.
function model(map, dir, size = 28, badge = true) {
  const svg = blocks(map, { size }).replaceAll('#1d1020', INK);
  const [vx, vy, vw, vh] = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  const s = size, n = map.length, w = map[0].length, top = Math.max(1, ...map.flat());
  const P = (x, y, z) => [(x - y) * s * 0.87, (x + y) * s * 0.5 - z * s];
  const zc = top / 2;
  const [tip, tail] = dir === 'top'
    ? [[0, -top * s - 8], [0, -top * s - 8 - (badge ? 1.25 : 0.9) * s]]
    : dir === 'front'
      ? [P(w / 2, n + 0.8, zc), P(w / 2, n + 2.2, zc)]
      : [P(w + 0.8, n / 2, zc), P(w + 2.2, n / 2, zc)];
  const len = Math.hypot(tip[0] - tail[0], tip[1] - tail[1]);
  const u = [(tip[0] - tail[0]) / len, (tip[1] - tail[1]) / len], v = [-u[1], u[0]];
  const at = (p, a, b) => [p[0] + u[0] * a + v[0] * b, p[1] + u[1] * a + v[1] * b];
  const neck = at(tip, -0.55 * s, 0), ws = 0.2 * s, hw = 0.46 * s;
  const arrow = [at(tail, 0, ws), at(neck, 0, ws), at(neck, 0, hw), tip, at(neck, 0, -hw), at(neck, 0, -ws), at(tail, 0, -ws)];
  const r = badge ? 0.58 * s : 0, c = at(tail, -r * 0.9, 0);
  const mark = `<g class="eye"><polygon points="${pts(arrow)}" fill="#ffe14d" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
    + (badge ? `<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" stroke="${INK}" stroke-width="3"/>`
    + `<text x="${c[0].toFixed(1)}" y="${(c[1] + r * 0.36).toFixed(1)}" text-anchor="middle" font-size="${(r * 1.05).toFixed(1)}" font-weight="700" fill="${INK}" font-family="G, sans-serif">${WORD[dir]}</text>` : '') + '</g>';
  const xs = [vx, vx + vw, c[0] - r - 3, c[0] + r + 3, ...arrow.map((p) => p[0])];
  const ys = [vy, vy + vh, c[1] - r - 3, c[1] + r + 3, ...arrow.map((p) => p[1])];
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  const box = [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0].map((d) => +d.toFixed(1)).join(' ');
  return svg.replace(/viewBox="[^"]+"/, `viewBox="${box}"`).replace('</svg>', `${mark}</svg>`);
}

// Seen from above: ground tiles in the picture's diamond layout, filled where a block stands.
function plan(m) {
  const n = m.length, s = 20, hw = s * 0.87;
  let out = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const cx = (x - y) * hw, cy = (x + y) * s * 0.5;
    const tile = pts([[cx, cy], [cx + hw, cy + s / 2], [cx, cy + s], [cx - hw, cy + s / 2]]);
    out += m[y][x]
      ? `<polygon points="${tile}" fill="${FACE.top}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`
      : `<polygon points="${tile}" fill="#e9e1f4" stroke="#c9bcdc" stroke-width="1.4" stroke-linejoin="round"/>`;
  }
  return `<svg viewBox="${(-n * hw - 3).toFixed(1)} -3 ${(2 * n * hw + 6).toFixed(1)} ${n * s + 6}">${out}</svg>`;
}

// Seen from the front or the side: stacks of squares on a ground line, always `rows` high.
function elevation(cols, rows, fill) {
  const s = 18, W = cols.length * s, H = rows * s;
  let out = '';
  cols.forEach((k, x) => {
    for (let z = 0; z < rows; z++) {
      const at = `x="${x * s + 1.5}" y="${H - (z + 1) * s + 1.5}" width="${s - 3}" height="${s - 3}" rx="3.5"`;
      out += z < k
        ? `<rect ${at} fill="${fill}" stroke="${INK}" stroke-width="2.2"/>`
        : `<rect ${at} fill="#e9e1f4" stroke="#c9bcdc" stroke-width="1.2"/>`;
    }
  });
  return `<svg viewBox="-4 -3 ${W + 8} ${H + 8}">${out}<path d="M-2 ${H + 2.5}H${W + 2}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></svg>`;
}

const picture = (c, m) => (m.dir === 'top' ? plan(c) : elevation(c, m.max, FACE[m.dir]));

// A few sparks flying out of a tapped answer.
function burst(el) {
  const box = h('i.tv-burst');
  for (let i = 0; i < 8; i++) box.append(h('b', { style: { '--a': `${i * 45 + 22}deg` } }));
  el.append(box);
}

export default {
  id: 'topview', cat: 'perception', name: '위에서 보기', who: 'raccoon',
  thumb: model([[1, 2], [1, 1]], 'top', 24, false),
  desc: '블록을 위·앞·옆에서 본 모습 고르기',
  line: '화살표 쪽에서 보면<br>어떤 모양일까?', hint: '겹친 블록은 한 칸으로 보여요',
  round(r) {
    const m = make(r.level, r.rng);
    r.stage.append(h('div.q', { html: `<b>${WORD[m.dir]}에서</b> 본 모습은?` }), h('div.isobox', {}, frag(model(m.map, m.dir))));
    r.pad.className = 'pad grid2';
    const buttons = m.choices.map((c) => btn(picture(c, m), (b) => {
      if (!r.live) return;
      if (c === m.answer) {
        b.classList.add('hit');
        burst(b);
        r.right();
      } else {
        b.classList.add('nope');
        buttons[m.choices.indexOf(m.answer)].classList.add('ans');
        r.wrong();
      }
    }, `view.${m.dir}`));
    r.pad.append(...buttons);
  },
};
