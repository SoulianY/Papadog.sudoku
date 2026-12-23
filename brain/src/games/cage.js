// 기억 · 새장 셔플: see which cage has the bird, then follow it while the covered cages trade places,
// two at a time crossing over and under along half an ellipse, or three turning round like a wheel.
import { h, onTap } from '../ui.js';
import { int } from '../rand.js';

// A move is a cycle of slots: the cage in move[i] goes to move[i + 1], the last one to move[0].
// Two slots swap; three are neighbours in the zigzag (a triangle) and turn round together.
export function make(level, rng) {
  const n = Math.min(6, 3 + Math.floor(level / 3));
  const moves = [];
  for (let i = 0; i < Math.min(12, 2 + level); i++) {
    if (level >= 3 && rng() < 0.4) {
      const s = int(rng, 0, n - 3), tri = [s, s + 1, s + 2];
      moves.push(rng() < 0.5 ? tri : tri.reverse());
    } else {
      const a = int(rng, 0, n - 1);
      let b = int(rng, 0, n - 2);
      if (b >= a) b++;
      moves.push([a, b]);
    }
  }
  return { n, bird: int(rng, 0, n - 1), moves, ms: Math.max(340, 700 - 40 * level) };
}

// Where the bird ends up.
export function follow(m) {
  let slot = m.bird;
  for (const mv of m.moves) { const i = mv.indexOf(slot); if (i >= 0) slot = mv[(i + 1) % mv.length]; }
  return slot;
}

// Cage centres on the rods: one row of three, or two rows in a zigzag order (slot i in row i % 2,
// column i >> 1) so that three slots in a row of numbers stand as a triangle. The group hangs low,
// with room above and below for a cage passing over or under (flattened further by route() if needed).
export function layout(n, W, H) {
  const rows = n <= 3 ? 1 : 2, cols = rows === 1 ? n : Math.ceil(n / 2), GAP = 30;
  const size = Math.min(92, W / cols - 14, (H - GAP * (rows - 1)) / (rows + 0.6) / 1.55), ch = size * 1.55;
  const arc = ch / 2 + 4, free = H - rows * ch - GAP * (rows - 1), below = Math.min(arc, free / 2);
  const rowY = (row) => H - below - ch / 2 - (rows - 1 - row) * (ch + GAP);
  const slots = Array.from({ length: n }, (_, i) => {
    const row = rows === 1 ? 0 : i % 2, c = rows === 1 ? i : i >> 1;
    const inRow = rows === 1 ? n : row === 0 ? cols : n - cols;
    return [W / 2 + (c - (inRow - 1) / 2) * (size + 14), rowY(row)];
  });
  return { rows, size, ch, arc, slots, rowY, lo: [size / 2 + 2, ch / 2 + 2], hi: [W - size / 2 - 2, H - ch / 2 - 2] };
}

// The paths of one move: pos(g, e) is where cage g stands at eased time e. A swap is half an ellipse,
// one cage on each side of the line between them (k picks which side, alternating); three cages turn
// round their centre. Near the edge the curve is flattened toward the straight line to stay in [lo, hi].
export function route(mv, L, k) {
  const { slots, size, arc, lo, hi } = L;
  const ctr = [0, 1].map((a) => mv.reduce((s, i) => s + slots[i][a], 0) / mv.length);
  const polar = (i) => [Math.hypot(slots[i][0] - ctr[0], slots[i][1] - ctr[1]), Math.atan2(slots[i][1] - ctr[1], slots[i][0] - ctr[0])];
  const go = mv.map((s, i) => {
    const to = mv[(i + 1) % mv.length], [r0, a0] = polar(s), [r1, a1] = polar(to);
    return { from: s, to, r0, r1, a0, d: (((a1 - a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) || 2 * Math.PI };
  });
  // Turns of a wheel in (0, 2π] sum to 2π when all go one way; otherwise go the other way. Swaps alternate.
  const back = mv.length === 2 ? k % 2 === 0 : go.reduce((s, g) => s + g.d, 0) > 3 * Math.PI;
  if (back) go.forEach((g) => (g.d -= 2 * Math.PI));
  // [straight-line point, curve point] per axis at eased time e.
  const at = (g, e) => {
    const S = slots[g.from], E = slots[g.to], line = (d) => S[d] + (E[d] - S[d]) * e;
    if (mv.length === 2) {
      // Far enough apart sideways to clear a cage's width, or up and down to clear its height.
      const u = [S[0] - ctr[0], S[1] - ctr[1]], len = Math.hypot(...u);
      const side = (back ? -1 : 1) * Math.min(len, size / 2 / (Math.abs(u[1]) / len) + 4, arc * len / Math.abs(u[0])) / len;
      return [0, 1].map((d) => [line(d), ctr[d] + u[d] * Math.cos(Math.PI * e) + (d ? u[0] : -u[1]) * side * Math.sin(Math.PI * e)]);
    }
    const rr = g.r0 + (g.r1 - g.r0) * e, a = g.a0 + g.d * e;
    return [0, 1].map((d) => [line(d), ctr[d] + rr * (d ? Math.sin(a) : Math.cos(a))]);
  };
  let fit = 1;
  for (let i = 1; i < 128; i++) for (const g of go) at(g, i / 128).forEach(([l, c], d) => {
    if (c < lo[d]) fit = Math.min(fit, (lo[d] - l) / (c - l));
    if (c > hi[d]) fit = Math.min(fit, (hi[d] - l) / (c - l));
  });
  // Between samples the curve may still poke out a hair: clamp that.
  return { go, pos: (g, e) => at(g, e).map(([l, c], d) => Math.min(hi[d], Math.max(lo[d], l + (c - l) * fit))) };
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// Cut-outs from the mockup: an empty cage, and the same cage with the bluebird inside.
const CAGE = '<img class="cage-pic" src="img/s/cage-empty.png" alt="" draggable="false"><img class="bird" src="img/s/cage-bird.png" alt="" draggable="false">';

export default {
  id: 'cage', cat: 'memory', name: '새장 셔플', who: 'cat',
  thumb: '<img src="img/s/cage-bird.png" alt="">',
  desc: '새가 든 새장을 눈으로 끝까지 따라가기',
  line: '새가 든 새장을 잘 봐!<br>섞여도 끝까지 따라가', hint: '새가 숨으면 새장이 위아래로 엇갈리고 빙글 돌며 섞여요',
  round(r) {
    const m = make(r.level, r.rng);
    const box = h('div.cages');
    const q = h('div.q', {}, '새가 어디 있는지 봐!');
    r.stage.append(q, box);
    const L = layout(m.n, box.clientWidth, box.clientHeight), { size, ch, slots } = L;
    // Each row of cages hangs from a rod.
    for (let row = 0; row < L.rows; row++) box.append(h('div.rod', { style: { top: `${L.rowY(row) - ch / 2 - 14}px` } }));
    const cages = slots.map((_, i) => {
      const el = h('div.cage', { html: CAGE });
      el.style.width = `${size}px`;
      el.style.height = `${ch}px`;
      if (i === m.bird) el.classList.add('has');
      box.append(el);
      return { el, slot: i };
    });
    // Moving cages pass in front of the standing ones; among themselves the lower one is in front.
    const place = (c, [x, y], moving) => {
      c.el.style.transform = `translate(${x - size / 2}px, ${y - ch / 2}px)`;
      c.el.style.zIndex = moving ? 1000 + Math.round(y) : 1;
    };
    cages.forEach((c) => place(c, slots[c.slot]));
    let k = 0;
    const turn = () => {
      if (k === m.moves.length) {
        q.textContent = '새는 어느 새장에?';
        box.classList.add('ask');
        return;
      }
      const mv = m.moves[k++], { go, pos } = route(mv, L, k);
      const who = go.map((g) => cages.find((c) => c.slot === g.from));
      let t = 0;
      r.frame((dt) => {
        t = Math.min(1, t + (dt * 1000) / m.ms);
        const e = ease(t);
        go.forEach((g, i) => place(who[i], pos(g, e), t < 1));
        if (t < 1) return;
        go.forEach((g, i) => (who[i].slot = g.to));
        r.after(70, turn);
        return false;
      });
    };
    r.after(1200, () => { box.classList.add('covered'); q.textContent = '섞는 중…'; r.after(500, turn); });
    cages.forEach((c) => onTap(c.el, () => {
      if (!box.classList.contains('ask') || !r.live) return;
      box.classList.remove('covered');
      c.slot === follow(m) ? r.right() : r.wrong();
    }));
  },
};
