// 기억 · 새장 셔플: see which cage has the bird, then follow it while the covered cages swap places.
import { h, onTap } from '../ui.js';
import { int } from '../rand.js';

export function make(level, rng) {
  const n = Math.min(6, 3 + Math.floor(level / 3));
  const swaps = [];
  for (let i = 0; i < Math.min(12, 2 + level); i++) {
    const a = int(rng, 0, n - 1);
    let b = int(rng, 0, n - 2);
    if (b >= a) b++;
    swaps.push([a, b]);
  }
  return { n, bird: int(rng, 0, n - 1), swaps, ms: Math.max(230, 650 - 45 * level) };
}

// Where the bird ends up: swaps exchange the cages standing in two slots.
export function follow(m) {
  let slot = m.bird;
  for (const [a, b] of m.swaps) slot = slot === a ? b : slot === b ? a : slot;
  return slot;
}

// Cut-outs from the mockup: an empty cage, and the same cage with the bluebird inside.
const CAGE = '<img class="cage-pic" src="img/s/cage-empty.png" alt="" draggable="false"><img class="bird" src="img/s/cage-bird.png" alt="" draggable="false">';

export default {
  id: 'cage', cat: 'memory', name: '새장 셔플', who: 'cat',
  thumb: '<img src="img/s/cage-bird.png" alt="">',
  desc: '새가 든 새장을 눈으로 끝까지 따라가기',
  line: '새가 든 새장을 잘 봐!<br>섞여도 끝까지 따라가', hint: '새가 숨으면 새장이 자리를 바꿔요',
  round(r) {
    const m = make(r.level, r.rng);
    const box = h('div.cages');
    const q = h('div.q', {}, '새가 어디 있는지 봐!');
    r.stage.append(q, box);
    const W = box.clientWidth, H = box.clientHeight;
    const cols = m.n <= 3 ? m.n : Math.ceil(m.n / 2), rows = m.n <= 3 ? 1 : 2;
    const size = Math.min(92, W / cols - 14, (H / rows - 30) / 1.55), ch = size * 1.55;
    const slots = Array.from({ length: m.n }, (_, i) => {
      const c = i % cols, row = Math.floor(i / cols), inRow = row === rows - 1 ? m.n - cols * (rows - 1) : cols;
      const x0 = (W - inRow * (size + 14)) / 2;
      return [x0 + c * (size + 14) + 7, (H - rows * (ch + 30)) / 2 + row * (ch + 30) + 26];
    });
    // Each row of cages hangs from a rod.
    for (let row = 0; row < rows; row++) box.append(h('div.rod', { style: { top: `${slots[row * cols][1] - 14}px` } }));
    const cages = slots.map((_, i) => {
      const el = h('div.cage', { html: CAGE });
      el.style.width = `${size}px`;
      el.style.height = `${ch}px`;
      if (i === m.bird) el.classList.add('has');
      box.append(el);
      return { el, slot: i };
    });
    const put = (c, ms) => { c.el.style.transition = `transform ${ms}ms ease-in-out`; c.el.style.transform = `translate(${slots[c.slot][0]}px, ${slots[c.slot][1]}px)`; };
    cages.forEach((c) => put(c, 0));
    let k = 0;
    const swap = () => {
      if (k === m.swaps.length) {
        q.textContent = '새는 어느 새장에?';
        box.classList.add('ask');
        return;
      }
      const [a, b] = m.swaps[k++];
      const ca = cages.find((c) => c.slot === a), cb = cages.find((c) => c.slot === b);
      ca.slot = b; cb.slot = a;
      put(ca, m.ms); put(cb, m.ms);
      r.after(m.ms + 60, swap);
    };
    r.after(1300, () => { box.classList.add('covered'); q.textContent = '섞는 중…'; r.after(500, swap); });
    cages.forEach((c) => onTap(c.el, () => {
      if (!box.classList.contains('ask') || !r.live) return;
      box.classList.remove('covered');
      c.slot === follow(m) ? r.right() : r.wrong();
    }));
  },
};
