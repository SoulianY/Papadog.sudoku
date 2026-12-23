// 기억 · 새장 셔플: see which cage has the bird, then follow it while the covered cages trade places,
// two at a time crossing over and under, or three turning round like a wheel.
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

const O = '#2a1d48';
const BARS = [18, 29, 40, 50, 60, 71, 82].map((x) => (x === 50 ? 'M50 20V102' : `M50 20Q${x} 20 ${x} 56V102`)).join('');
const BIRD = `<g transform="translate(50 96) scale(1.18) translate(-50 -96)"><g class="bird"><path d="M34 84l-13 4 5-12z" fill="#2f7fc4" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="58" cy="68" r="11" fill="#4aa3e8" stroke="${O}" stroke-width="3.5"/><ellipse cx="46" cy="82" rx="17" ry="14" fill="#4aa3e8" stroke="${O}" stroke-width="3.5"/>
  <circle cx="58" cy="68" r="9.3" fill="#4aa3e8"/><ellipse cx="50" cy="86" rx="10" ry="7" fill="#cfeeff"/>
  <path d="M33 78q11-7 19 2q-9 8-19-2z" fill="#2f7fc4" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M68 66l9 4-9 4z" fill="#ffa62b" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="61" cy="65" r="2.8" fill="${O}"/><circle cx="62" cy="64" r="1" fill="#fff"/><ellipse cx="59" cy="73" rx="3.5" ry="2" fill="#ff7aa8" opacity=".6"/></g></g>`;
// A brass birdcage (100×120): interior, bird on its perch, bars in front.
const cage = (bird) => `<svg viewBox="0 0 100 120">
  <path d="M14 104V56C14 30 30 18 50 18S86 30 86 56V104Z" fill="#fff6dc" opacity=".6"/>
  <rect x="24" y="94" width="52" height="5" rx="2.5" fill="#a8744a" stroke="${O}" stroke-width="2.5"/>
  <circle cx="50" cy="9" r="5.5" fill="none" stroke="${O}" stroke-width="5"/><circle cx="50" cy="9" r="5.5" fill="none" stroke="#f0b93a" stroke-width="2"/>
  <path d="${BARS}" fill="none" stroke="${O}" stroke-width="5.5" stroke-linecap="round"/><path d="${BARS}" fill="none" stroke="#f0b93a" stroke-width="2.6" stroke-linecap="round"/>${bird ? BIRD : ''}
  <circle cx="50" cy="19" r="5" fill="#f0b93a" stroke="${O}" stroke-width="3"/>
  <rect x="13" y="52" width="74" height="8" rx="4" fill="#f0b93a" stroke="${O}" stroke-width="3"/>
  <rect x="8" y="100" width="84" height="14" rx="6" fill="#c47f2a" stroke="${O}" stroke-width="4"/><rect x="15" y="104" width="46" height="3" rx="1.5" fill="#fff" opacity=".4"/></svg>`;
const CLOTH = `<svg viewBox="0 0 100 120"><path d="M50 6C22 6 8 30 8 58V108Q16 117 25 108Q33 117 42 108Q50 117 58 108Q67 117 75 108Q84 117 92 108V58C92 30 78 6 50 6Z" fill="#d4453a" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M30 28Q25 68 28 104M50 22V106M70 28Q75 68 72 104" fill="none" stroke="#a52e22" stroke-width="3" stroke-linecap="round" opacity=".7"/>
  <path d="M10 98H90" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M10 98H90" stroke="#ffd23f" stroke-width="3.5" stroke-linecap="round"/>
  <ellipse cx="30" cy="40" rx="5" ry="13" fill="#fff" opacity=".28" transform="rotate(18 30 40)"/>
  <circle cx="50" cy="8" r="6" fill="#ffd23f" stroke="${O}" stroke-width="3"/></svg>`;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export default {
  id: 'cage', cat: 'memory', name: '새장 셔플', who: 'cat',
  thumb: cage(true),
  desc: '새가 든 새장을 눈으로 끝까지 따라가기',
  line: '새가 든 새장을 잘 봐!<br>섞여도 끝까지 따라가', hint: '새장이 위아래로 엇갈리고 빙글 돌며 섞여요',
  round(r) {
    const m = make(r.level, r.rng);
    const box = h('div.cages', {}, h('div.cage-rod'));
    const q = h('div.q', {}, '새가 어디 있는지 봐!');
    r.stage.append(q, box);
    const W = box.clientWidth, H = box.clientHeight;
    // Zigzag: even slots on the upper line, odd slots on the lower one. Around it stays room for a swapping
    // cage to pass by: a quarter cage at the sides, about half a cage (arc) above and below.
    const TOP = 24, BOT = 4;
    let size = Math.min(124, (W - 16) / (m.n === 3 ? 2.9 : (m.n - 1) * 0.55 + 1.5)), ch, sp, dy, arc;
    for (;;) {
      ch = size * 1.2; sp = Math.min(size * 0.7, (W - 16 - size * 1.5) / (m.n - 1)); dy = ch + 8; arc = ch / 2 + 4;
      if (TOP + BOT + 2 * arc + dy + ch <= H || size < 40) break;
      size *= 0.96;
    }
    const cy = H - BOT - arc - (dy + ch) / 2; // hang low (thumb zone); the rod and strings fill the top
    const slots = Array.from({ length: m.n }, (_, i) => [W / 2 + (i - (m.n - 1) / 2) * sp, cy + (i % 2 ? dy : -dy) / 2]);
    const lo = [size / 2, TOP + ch / 2], hi = [W - size / 2, H - BOT - ch / 2];
    const cages = slots.map((p, i) => {
      const inner = h('div.cage-in', { html: cage(i === m.bird) }, h('div.cloth', { html: CLOTH }));
      const el = h('div.cage', { style: { width: `${size}px`, height: `${ch}px` } }, inner);
      const str = h('div.cage-str');
      box.append(str, el);
      return { el, inner, str, slot: i };
    });
    // Moving cages pass in front of the standing ones; among themselves the lower one is in front.
    const place = (c, [x, y], moving) => {
      c.el.style.transform = `translate(${x - size / 2}px, ${y - ch / 2}px)`;
      c.el.style.zIndex = moving ? 1000 + Math.round(y) : 1;
      c.str.style.transform = `translate(${x}px, ${y - ch / 2 + 4 - H}px)`;
    };
    cages.forEach((c) => place(c, slots[c.slot]));

    // A swap: the two cages trade places along half an ellipse, one on each side of the line between them,
    // so they cross over and under (or left and right). Three cages turn round their centre like a wheel.
    let k = 0;
    const turn = () => {
      if (k === m.moves.length) {
        q.textContent = '새는 어느 새장에?';
        box.classList.add('ask');
        return;
      }
      const mv = m.moves[k++];
      const ctr = [0, 1].map((a) => mv.reduce((s, i) => s + slots[i][a], 0) / mv.length);
      const polar = (i) => [Math.hypot(slots[i][0] - ctr[0], slots[i][1] - ctr[1]), Math.atan2(slots[i][1] - ctr[1], slots[i][0] - ctr[0])];
      const go = mv.map((s, i) => {
        const to = mv[(i + 1) % mv.length], [r0, a0] = polar(s), [r1, a1] = polar(to);
        return { c: cages.find((c) => c.slot === s), from: s, to, r0, r1, a0, d: (((a1 - a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) || 2 * Math.PI };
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
      // Near the edge, flatten the curve toward the straight line until it stays in the box.
      let fit = 1;
      for (let i = 1; i < 32; i++) for (const g of go) at(g, i / 32).forEach(([l, c], d) => {
        if (c < lo[d]) fit = Math.min(fit, (lo[d] - l) / (c - l));
        if (c > hi[d]) fit = Math.min(fit, (hi[d] - l) / (c - l));
      });
      let t = 0;
      r.frame((dt) => {
        t = Math.min(1, t + (dt * 1000) / m.ms);
        const e = ease(t);
        for (const g of go) place(g.c, at(g, e).map(([l, c]) => l + (c - l) * fit), t < 1);
        if (t < 1) return;
        for (const g of go) g.c.slot = g.to;
        r.after(70, turn);
        return false;
      });
    };
    r.after(1200, () => { box.classList.add('covered'); q.textContent = '잘 따라가!'; r.after(500, turn); });

    const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    cages.forEach((c) => onTap(c.el, () => {
      if (!box.classList.contains('ask') || !r.live) return;
      box.classList.replace('ask', 'done');
      const ok = c.slot === follow(m), win = cages.find((x) => x.slot === follow(m));
      c.inner.classList.add('open');
      kick(c.inner, ok ? 'yes' : 'no');
      if (ok) for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * Math.PI;
        c.inner.append(h('i.cage-spark', { style: { '--dx': `${Math.cos(a) * size * 0.75}px`, '--dy': `${Math.sin(a) * size * 0.75}px` } }));
      }
      else win.inner.classList.add('open', 'show');
      ok ? r.right() : r.wrong();
    }));
  },
};
