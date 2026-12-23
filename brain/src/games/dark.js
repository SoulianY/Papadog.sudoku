// 직감 · 손전등 숲: animals wander in the dark; drag the torch to see them, then pick the kind there is most of.
// Outside the light every animal is the same round shadow with blinking eyes, so you cannot tell what it is.
// Answering lights up the whole forest and shows how many of each there were.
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

// One shadow for every kind: nothing in it depends on the animal.
export const SHADE = '<svg viewBox="0 0 100 100" width="100%" height="100%"><ellipse cx="50" cy="56" rx="38" ry="34" fill="#1c2a3a"/>'
  + '<g class="dark-eyes" fill="#ffe58a"><ellipse cx="38" cy="50" rx="6.5" ry="7.5"/><ellipse cx="62" cy="50" rx="6.5" ry="7.5"/></g></svg>';

export default {
  id: 'dark', cat: 'intuition', name: '손전등 숲', who: 'raccoon',
  thumb: sprite('owlet'),
  desc: '어둠 속 동물을 비춰 보고 가장 많은 동물 고르기',
  line: '손가락으로 숲을 비춰 봐!<br>가장 많은 동물은?', hint: '그림자만 보이는 동물을 손전등으로 비춰 봐요',
  round(r) {
    const m = make(r.level, r.rng);
    const box = h('div.dark');
    const lamp = h('div.lamp'), night = h('div.dark-night');
    r.stage.append(h('div.q', { html: '가장 <b>많은</b> 동물은?' }), box);
    const buttons = {};
    // Answer: the forest lights up and every button shows how many of that kind there were.
    const answer = (k, b) => {
      if (!r.live) return;
      box.classList.add('dark-open');
      m.kinds.forEach((kind, i) => buttons[kind].append(h('i.dark-cnt', {}, `×${m.counts[i]}`)));
      buttons[m.answer].classList.add('dark-ans');
      if (k === m.answer) r.right();
      else { b.classList.add('dark-bad'); r.wrong(); }
    };
    for (const k of shuffle(r.rng, m.kinds)) r.pad.append(buttons[k] = btn(sprite(k, 46), (b) => answer(k, b)));
    const W = box.clientWidth, H = box.clientHeight, S = 34;
    const walkers = shuffle(r.rng, m.kinds.flatMap((k, i) => Array(m.counts[i]).fill(k))).map((k) => {
      const el = h('div.walker', { html: sprite(k, S) });
      const shade = h('div.walker.dark-shade', { html: SHADE, style: { '--blink': `${(-r.rng() * 4).toFixed(2)}s` } });
      box.append(el); night.append(shade);
      const a = r.rng() * Math.PI * 2;
      return { els: [el, shade], x: r.rng() * (W - S), y: r.rng() * (H - S), vx: Math.cos(a) * m.speed, vy: Math.sin(a) * m.speed };
    });
    box.append(lamp, night);
    box.style.setProperty('--dark-r', `${m.light}px`);
    let lx = W / 2, ly = H / 2;
    const aim = (e) => {
      const b = box.getBoundingClientRect();
      lx = Math.max(0, Math.min(W, e.clientX - b.left)); ly = Math.max(0, Math.min(H, e.clientY - b.top));
    };
    box.addEventListener('pointerdown', (e) => { try { box.setPointerCapture(e.pointerId); } catch { /* no live pointer */ } aim(e); });
    box.addEventListener('pointermove', aim);
    r.frame((dt) => {
      for (const w of walkers) {
        w.x += w.vx * dt; w.y += w.vy * dt;
        if (w.x < 0 || w.x > W - S) { w.vx *= -1; w.x = Math.max(0, Math.min(W - S, w.x)); }
        if (w.y < 0 || w.y > H - S) { w.vy *= -1; w.y = Math.max(0, Math.min(H - S, w.y)); }
        w.els[0].style.transform = w.els[1].style.transform = `translate(${w.x}px, ${w.y}px)`;
      }
      box.style.setProperty('--lx', `${lx}px`);
      box.style.setProperty('--ly', `${ly}px`);
      lamp.style.background = `radial-gradient(circle at ${lx}px ${ly}px, rgba(255,226,140,0.5) 0, rgba(255,200,90,0.22) ${m.light * 0.6}px, rgba(255,240,180,0.35) ${m.light - 2}px, #04030c ${m.light + 1}px)`; // warm torch light, solid dark outside
    });
  },
};
