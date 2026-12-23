// 분석 · 저울 추리: from a few balances, work out which thing is the heaviest (or the lightest).
import { h, btn } from '../ui.js';
import { sprite, THINGS, ANIMALS } from '../art.js';
import { pick, sample, shuffle } from '../rand.js';

// weights: a hidden ranking. Every item but the answer loses (or wins) against someone on a balance,
// so exactly one item is never beaten and the answer is certain. From level 5 each item meets only its
// next in line (A>B, B>C …), so the answer has to be chained together across the balances.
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

export default {
  id: 'scale', cat: 'analysis', name: '저울 추리', who: 'cat',
  thumb: '<svg viewBox="0 0 100 90"><g stroke="#1a1030" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M50 18v58M30 82h40" fill="none" stroke-width="10"/><path d="M50 18v58M30 82h40" fill="none" stroke="#e0b030" stroke-width="4"/><path d="M14 30l72-12" fill="none" stroke-width="9"/><path d="M14 30l72-12" fill="none" stroke="#ffd23f" stroke-width="3"/><path d="M14 30L4 56M14 30l10 26M86 18L76 42M86 18l10 24" fill="none" stroke-width="2.5"/><circle cx="14" cy="44" r="10" fill="#ec4a32"/><path d="M76 34l5-8 5 8 9 1-6 6 2 8-10-4-10 4 2-8-6-6z" fill="#ffd23f"/><path d="M0 56c4 10 24 10 28 0zM72 42c4 10 24 10 28 0z" fill="#e0b030"/></g></svg>',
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
    for (const id of shuffle(r.rng, m.items)) r.pad.append(btn(sprite(id, 48), () => (id === m.answer ? r.right() : r.wrong())));
  },
};
