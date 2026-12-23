// 분석 · 저울 추리: a tall stand with a balance on every floor; work out the heaviest (or lightest) thing.
import { h, btn } from '../ui.js';
import { sprite, THINGS, ANIMALS } from '../art.js';
import { pick, sample, shuffle } from '../rand.js';

// weights: a hidden ranking. Every item but the answer loses (or wins) against someone on a balance,
// so exactly one item is never beaten and the answer is certain. From level 5 each item meets only its
// next in line (A>B, B>C …), so the answer has to be chained together across the floors.
export function make(level, rng) {
  const n = Math.min(5, 3 + Math.floor(level / 3));
  const items = sample(rng, [...THINGS, ...ANIMALS], n);
  const weight = Object.fromEntries(shuffle(rng, items).map((id, i) => [id, i + 1]));
  const ask = level < 4 || rng() < 0.5 ? 'heavy' : 'light';
  const better = (a, b) => (ask === 'heavy' ? weight[a] > weight[b] : weight[a] < weight[b]);
  const answer = items.find((a) => items.every((b) => a === b || better(a, b)));
  const gap = (a, b) => Math.abs(weight[a] - weight[b]);
  const pairs = shuffle(rng, items.filter((a) => a !== answer).map((a) => {
    const up = items.filter((x) => better(x, a));
    const b = level < 5 ? pick(rng, up) : up.find((x) => gap(x, a) === 1);
    return rng() < 0.5 ? [a, b] : [b, a];
  }));
  return { items, weight, ask, answer, pairs };
}

// The stand, in a 320-wide view box: one beam per floor on a shared post, pans hanging from the ends.
const X = 160, L = 112, D = 58, S = 50, TOP = 26, FLOOR = 112, TILT = 8;

function pan(id, x, y) {
  return `<g class="scale-pan" style="transform-origin:${x}px ${y}px">
    <path class="scale-cord" d="M${x - 34} ${y + D}L${x} ${y}L${x + 34} ${y + D}"/>
    <g transform="translate(${x - S / 2} ${y + D - S + 3})"><g class="scale-item" data-id="${id}">${sprite(id, S)}</g></g>
    <path class="scale-dish" d="M${x - 40} ${y + D}h80c-3 8-18 12-40 12s-37-4-40-12z"/>
    <circle class="scale-hook" cx="${x}" cy="${y}" r="4"/></g>`;
}

function tower(m) {
  const k = m.pairs.length, H = TOP + (k - 1) * FLOOR + 104, foot = H - 14;
  const floors = m.pairs.map(([a, b], i) => {
    const y = TOP + i * FLOOR, t = (m.weight[a] > m.weight[b] ? -1 : 1) * TILT; // left side down → anticlockwise
    return `<g class="scale-arm" data-t="${t}" style="transform-origin:${X}px ${y}px">
      <rect class="scale-beam" x="${X - L - 6}" y="${y - 5}" width="${2 * L + 12}" height="10" rx="5"/>
      <path class="scale-glint" d="M${X - L + 4} ${y - 1.5}H${X - 14}M${X + 14} ${y - 1.5}H${X + L - 4}"/>
      ${pan(a, X - L, y)}${pan(b, X + L, y)}</g>
      <circle class="scale-pivot" cx="${X}" cy="${y}" r="8"/><circle class="scale-pin" cx="${X}" cy="${y}" r="3"/>`;
  });
  return `<svg class="scale-tower" viewBox="0 0 320 ${H}">
    <rect class="scale-post" x="${X - 7}" y="${TOP - 14}" width="14" height="${foot - TOP + 14}" rx="5"/>
    <circle class="scale-pivot" cx="${X}" cy="${TOP - 16}" r="7"/>
    <path class="scale-base" d="M${X - 52} ${foot + 10}c0-10 8-14 20-14h64c12 0 20 4 20 14z"/>
    ${floors.join('')}</svg>`;
}

export default {
  id: 'scale', cat: 'analysis', name: '저울 추리', who: 'cat',
  thumb: `<svg viewBox="0 0 100 100" fill="none" stroke="#2a1d48" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <rect x="46" y="20" width="8" height="64" rx="3" fill="#d99a2b"/><path d="M28 92c0-6 5-9 12-9h20c7 0 12 3 12 9z" fill="#d99a2b"/>
    <g transform="rotate(-10 50 26)"><rect x="10" y="22" width="80" height="8" rx="4" fill="#f4c542"/>
      <g transform="rotate(10 14 26)"><path d="M3 58L14 26 25 58" stroke-width="2.5"/><circle cx="14" cy="48" r="10" fill="#ec4a32"/><path d="M0 58h28c-2 7-8 9-14 9s-12-2-14-9z" fill="#f4c542"/></g>
      <g transform="rotate(10 86 26)"><path d="M75 58L86 26 97 58" stroke-width="2.5"/><path d="M86 42l3 6 7 1-5 4 1 6-6-3-6 3 1-6-5-4 7-1z" fill="#ffd23f" stroke-width="2.5"/><path d="M72 58h28c-2 7-8 9-14 9s-12-2-14-9z" fill="#f4c542"/></g></g>
    <circle cx="50" cy="26" r="6" fill="#fff3c4"/></svg>`,
  desc: '층층이 쌓인 저울을 보고 가장 무거운(가벼운) 것 찾기',
  line: '저울을 잘 보고<br>답을 골라!', hint: '내려간 쪽이 더 무거워요',
  round(r) {
    const m = make(r.level, r.rng);
    const stand = h('div.scale-stand', { html: tower(m) });
    r.stage.append(h('div.q', { html: m.ask === 'heavy' ? '가장 <b>무거운</b> 것은?' : '가장 <b>가벼운</b> 것은?' }), stand);
    stand.querySelectorAll('.scale-arm').forEach((arm, i) => r.after(80 + i * 110, () => arm.style.setProperty('--t', `${arm.dataset.t}deg`)));
    const glow = (id, cls) => stand.querySelectorAll(`.scale-item[data-id="${id}"]`).forEach((el) => el.classList.add(cls));
    const keys = {};
    for (const id of shuffle(r.rng, m.items)) {
      keys[id] = r.pad.appendChild(btn(sprite(id, 42), (b) => {
        if (!r.live) return;
        glow(m.answer, 'scale-win');
        keys[m.answer].classList.add('scale-win');
        if (id === m.answer) return r.right();
        b.classList.add('scale-bad');
        glow(id, 'scale-bad');
        r.wrong();
      }));
    }
  },
};
