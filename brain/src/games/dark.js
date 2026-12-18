// 직감 · 손전등 숲: animals wander in the dark; drag the torch to see them, then pick the kind there is most of.
import { h, btn } from '../ui.js';
import { sprite } from '../art.js';
import { int, sample, shuffle } from '../rand.js';

const WALKERS = ['deer', 'rabbit', 'fox', 'owlet', 'pigeon', 'bee'];

export function make(level, rng) {
  const kinds = sample(rng, WALKERS, level >= 6 ? 4 : 3);
  const total = Math.min(16, 6 + level);
  for (;;) {
    const counts = kinds.map(() => 1);
    for (let i = kinds.length; i < total; i++) counts[int(rng, 0, kinds.length - 1)]++;
    const max = Math.max(...counts);
    if (counts.filter((c) => c === max).length === 1) {
      return { kinds, counts, answer: kinds[counts.indexOf(max)], speed: 22 + 6 * level, light: Math.max(44, 78 - 3.5 * level) };
    }
  }
}

export default {
  id: 'dark', cat: 'intuition', name: '손전등 숲', who: 'raccoon',
  thumb: sprite('owlet'),
  desc: '어둠 속 동물을 비춰 보고 가장 많은 동물 고르기',
  line: '손가락으로 숲을 비춰 봐!<br>가장 많은 동물은?', hint: '동물들이 계속 돌아다녀요',
  round(r) {
    const m = make(r.level, r.rng);
    const box = h('div.dark');
    const lamp = h('div.lamp');
    r.stage.append(h('div.q', { html: '가장 <b>많은</b> 동물은?' }), box);
    for (const k of shuffle(r.rng, m.kinds)) r.pad.append(btn(sprite(k, 46), () => (k === m.answer ? r.right() : r.wrong())));
    const W = box.clientWidth, H = box.clientHeight, S = 34;
    const walkers = shuffle(r.rng, m.kinds.flatMap((k, i) => Array(m.counts[i]).fill(k))).map((k) => {
      const el = h('div.walker', { html: sprite(k, S) });
      box.append(el);
      const a = r.rng() * Math.PI * 2;
      return { el, x: r.rng() * (W - S), y: r.rng() * (H - S), vx: Math.cos(a) * m.speed, vy: Math.sin(a) * m.speed };
    });
    box.append(lamp);
    let lx = W / 2, ly = H / 2;
    const aim = (e) => { const b = box.getBoundingClientRect(); lx = e.clientX - b.left; ly = e.clientY - b.top; };
    box.addEventListener('pointerdown', (e) => { box.setPointerCapture(e.pointerId); aim(e); });
    box.addEventListener('pointermove', aim);
    r.frame((dt) => {
      for (const w of walkers) {
        w.x += w.vx * dt; w.y += w.vy * dt;
        if (w.x < 0 || w.x > W - S) { w.vx *= -1; w.x = Math.max(0, Math.min(W - S, w.x)); }
        if (w.y < 0 || w.y > H - S) { w.vy *= -1; w.y = Math.max(0, Math.min(H - S, w.y)); }
        w.el.style.transform = `translate(${w.x}px, ${w.y}px)`;
      }
      lamp.style.background = `radial-gradient(circle at ${lx}px ${ly}px, rgba(255,226,140,0.5) 0, rgba(255,200,90,0.22) ${m.light * 0.6}px, rgba(255,240,180,0.35) ${m.light - 2}px, #04030c ${m.light + 1}px)`; // warm torch light, solid dark outside
    });
  },
};
