// 숫자 · 시계 셈: read the clock, then work out the time some minutes later (or earlier).
import { h, btn, frag } from '../ui.js';
import { int, pick, shuffle } from '../rand.js';

const fmt = (t) => { const m = ((t % 720) + 720) % 720; return `${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, '0')}`; };

export function make(level, rng) {
  const start = int(rng, 0, 143) * 5; // minutes after 12:00, 12-hour face
  const delta = int(rng, 2, level < 3 ? 6 : level < 6 ? 18 : 36) * 5;
  const back = level >= 6 && rng() < 0.4;
  const end = start + (back ? -delta : delta);
  const wrong = new Set();
  for (const d of shuffle(rng, [5, -5, 10, -10, 60, -60, 30, -30])) if (wrong.size < 3) wrong.add(fmt(end + d));
  return { start, delta, back, answer: fmt(end), choices: shuffle(rng, [fmt(end), ...wrong]) };
}

// A pixel clock face with hands.
export function face(t) {
  const m = ((t % 720) + 720) % 720, a = (m % 60) * 6, b = m / 2;
  const tick = (i) => { const r = (i * 30 * Math.PI) / 180; return `<rect x="${49 + Math.sin(r) * 38}" y="${49 - Math.cos(r) * 38}" width="${i % 3 ? 2 : 4}" height="${i % 3 ? 2 : 4}" fill="#2a2140"/>`; };
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" shape-rendering="crispEdges">
    <circle cx="50" cy="50" r="46" fill="#fbf7ee" stroke="#2a2140" stroke-width="5"/>${Array.from({ length: 12 }, (_, i) => tick(i)).join('')}
    ${[[12, 50, 26], [3, 77, 54], [6, 50, 82], [9, 23, 54]].map(([n, x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="G" font-weight="700" font-size="12" fill="#2a2140">${n}</text>`).join('')}
    <rect x="47.5" y="26" width="5" height="25" fill="#2a2140" transform="rotate(${b} 50 50)"/>
    <rect x="48.5" y="14" width="3" height="37" fill="#ec4a32" transform="rotate(${a} 50 50)"/>
    <rect x="46" y="46" width="8" height="8" fill="#2a2140"/></svg>`;
}

export default {
  id: 'clock', cat: 'number', name: '시계 셈', who: 'raccoon',
  thumb: face(130),
  desc: '시계를 보고 몇 분 뒤(앞)의 시각 고르기',
  line: '지금 몇 시일까?<br>그 다음 시각을 계산해!', hint: '긴 바늘이 분, 짧은 바늘이 시예요',
  round(r) {
    const m = make(r.level, r.rng);
    const d = m.delta >= 60 ? `${Math.floor(m.delta / 60)}시간${m.delta % 60 ? ` ${m.delta % 60}분` : ''}` : `${m.delta}분`;
    r.stage.append(h('div.q', { html: `<b>${d} ${m.back ? '전' : '후'}</b>의 시각은?` }), h('div.clockbox', {}, frag(face(m.start))));
    r.pad.className = 'pad grid2';
    for (const c of m.choices) r.pad.append(btn(c, () => (c === m.answer ? r.right() : r.wrong())));
  },
};
