// 분석 · 저울 추리: from a few balances, work out which thing is the heaviest (or the lightest).
import { h, btn } from '../ui.js';
import { sprite, THINGS, ANIMALS } from '../art.js';
import { pick, sample, shuffle } from '../rand.js';

// weights: a hidden ranking. Every item but the answer loses (or wins) against someone on a balance,
// so exactly one item is never beaten and the answer is certain.
export function make(level, rng) {
  const n = Math.min(5, 3 + Math.floor(level / 3));
  const items = sample(rng, [...THINGS, ...ANIMALS], n);
  const weight = Object.fromEntries(shuffle(rng, items).map((id, i) => [id, i + 1]));
  const ask = level < 4 || rng() < 0.5 ? 'heavy' : 'light';
  const better = (a, b) => (ask === 'heavy' ? weight[a] > weight[b] : weight[a] < weight[b]);
  const answer = items.find((a) => items.every((b) => a === b || better(a, b)));
  const pairs = shuffle(rng, items.filter((a) => a !== answer).map((a) => {
    const b = pick(rng, items.filter((x) => better(x, a)));
    return rng() < 0.5 ? [a, b] : [b, a];
  }));
  return { items, weight, ask, answer, pairs };
}

export default {
  id: 'scale', cat: 'analysis', name: '저울 추리', who: 'cat',
  thumb: '<svg viewBox="0 0 16 14" shape-rendering="crispEdges"><path d="M7 3h2v9h-2zM4 12h8v2h-8zM1 3h14v1h-14z" fill="#c99a12"/><path d="M1 4h1v3h-1zM14 4h1v3h-1zM0 7h4v1h-4zM12 7h4v1h-4z" fill="#8a6a05"/><path d="M1 5h2v2h-2z" fill="#e8463a"/><path d="M13 5h2v2h-2z" fill="#ffd23f"/></svg>',
  desc: '저울 여러 개를 보고 가장 무거운(가벼운) 것 찾기',
  line: '저울을 잘 보고<br>답을 골라!', hint: '내려간 쪽이 더 무거워요',
  round(r) {
    const m = make(r.level, r.rng);
    const sz = m.pairs.length > 2 ? 40 : 50;
    const scales = m.pairs.map(([a, b]) => {
      const tilt = m.weight[a] > m.weight[b] ? -1 : 1; // left side down → beam turns anticlockwise
      return h('div.scale', { style: { '--t': `${tilt * 9}deg`, '--sz': `${sz}px` } },
        h('div.beam', {}, h('div.pan.l', { html: sprite(a, sz) }), h('div.pan.r', { html: sprite(b, sz) })), h('div.post'));
    });
    r.stage.append(h('div.q', { html: m.ask === 'heavy' ? '가장 <b>무거운</b> 것은?' : '가장 <b>가벼운</b> 것은?' }), h('div.scales', {}, scales));
    for (const id of shuffle(r.rng, m.items)) r.pad.append(btn(sprite(id, 42), () => (id === m.answer ? r.right() : r.wrong())));
  },
};
