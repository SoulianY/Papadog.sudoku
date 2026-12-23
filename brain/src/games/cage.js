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
  return { n, bird: int(rng, 0, n - 1), moves, ms: Math.max(380, 820 - 45 * level) };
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
    // Zigzag: even slots on the upper line, odd slots on the lower one.
    const size = Math.min(124, (W - 16) / (m.n === 3 ? 2.6 : (m.n - 1) * 0.55 + 1), (H * 0.78 - 8) / 2.4);
    const ch = size * 1.2, sp = Math.min(size * 0.95, (W - 16 - size) / (m.n - 1)), dy = Math.max(ch + 8, Math.min(H * 0.36, ch * 1.4));
    const cy = Math.min(H * 0.66, H - 12 - (ch + dy) / 2);
    const slots = Array.from({ length: m.n }, (_, i) => [W / 2 + (i - (m.n - 1) / 2) * sp, cy + (i % 2 ? dy : -dy) / 2]);
    const cages = slots.map((p, i) => {
      const inner = h('div.cage-in', { html: cage(i === m.bird) }, h('div.cloth', { html: CLOTH }));
      const el = h('div.cage', { style: { width: `${size}px`, height: `${ch}px` } }, inner);
      const str = h('div.cage-str');
      box.append(str, el);
      return { el, inner, str, slot: i };
    });
    const place = (c, [x, y]) => {
      x = Math.max(size / 2, Math.min(W - size / 2, x));
      y = Math.max(ch / 2 + 16, Math.min(H - ch / 2 - 2, y));
      c.el.style.transform = `translate(${x - size / 2}px, ${y - ch / 2}px)`;
      c.el.style.zIndex = 1 + Math.round(y);
      c.str.style.transform = `translate(${x}px, ${y - ch / 2 + 4 - H}px)`;
    };
    cages.forEach((c) => place(c, slots[c.slot]));

    // Every cage in a move turns round the move's centre, all the same way: a swap crosses over and under.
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
        const [r0, a0] = polar(s), [r1, a1] = polar(mv[(i + 1) % mv.length]);
        return { c: cages.find((c) => c.slot === s), r0, r1, a0, d: (((a1 - a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) || 2 * Math.PI, to: mv[(i + 1) % mv.length] };
      });
      // Deltas in (0, 2π] sum to 2π when all turn one way; otherwise turn the other way.
      const back = mv.length === 2 ? k % 2 === 0 : go.reduce((s, g) => s + g.d, 0) > 3 * Math.PI;
      if (back) go.forEach((g) => (g.d -= 2 * Math.PI));
      let t = 0;
      r.frame((dt) => {
        t = Math.min(1, t + (dt * 1000) / m.ms);
        const e = ease(t);
        for (const g of go) {
          const rr = g.r0 + (g.r1 - g.r0) * e, a = g.a0 + g.d * e;
          place(g.c, [ctr[0] + rr * Math.cos(a), ctr[1] + rr * Math.sin(a)]);
        }
        if (t < 1) return;
        for (const g of go) g.c.slot = g.to;
        r.after(70, turn);
        return false;
      });
    };
    r.after(1400, () => { box.classList.add('covered'); q.textContent = '잘 따라가!'; r.after(600, turn); });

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
