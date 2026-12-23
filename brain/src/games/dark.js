// 직감 · 손전등 숲: animals wander a dark forest as shining eyes; drag the torch to light them up,
// then pick the kind there is most of. Answering lights the whole forest and shows the counts.
import { h, btn } from '../ui.js';
import { sprite, ANIMALS } from '../art.js';
import { int, sample, shuffle } from '../rand.js';

export function make(level, rng) {
  const kinds = sample(rng, ANIMALS.filter((a) => a !== 'fish'), level >= 6 ? 4 : 3);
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

// The two edges of the torch beam: from the lens (tx, ty) to the points where it touches the light circle.
export function beam(tx, ty, lx, ly, r) {
  const d = Math.hypot(lx - tx, ly - ty);
  if (d <= r) return null;
  const a = Math.atan2(ly - ty, lx - tx), b = Math.asin(r / d), k = Math.sqrt(d * d - r * r);
  return [a - b, a + b].map((t) => [tx + k * Math.cos(t), ty + k * Math.sin(t)]);
}

const O = '#2a1d48';
// A rounded pine: trunk and three tiers, base centre at (x, b), scale s.
const pine = (x, b, s, fill, stroke) => {
  const tiers = [[12, 42, 27], [30, 60, 21], [48, 76, 15]].map(([lo, hi, w]) => {
    const y1 = b - lo * s, y0 = b - hi * s;
    return `<path d="M${x} ${y0}L${x + w * s} ${y1}Q${x} ${y1 + 6 * s} ${x - w * s} ${y1}Z"/>`;
  }).join('');
  return `<g fill="${fill}" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"><rect x="${x - 3 * s}" y="${b - 14 * s}" width="${6 * s}" height="${14 * s}" rx="${2 * s}"/>${tiers}</g>`;
};
// The forest, once in the dark and once under the torch; both layers line up exactly.
const forest = (p) => `<svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMax slice">
  <rect width="300" height="400" fill="${p.sky}"/>${p.stars ?? ''}
  ${[[45, 250], [150, 246], [262, 252]].map(([x, b]) => pine(x, b, 0.6, p.far, p.farLine)).join('')}
  ${[[18, 302], [72, 296], [126, 304], [182, 298], [238, 302], [292, 296]].map(([x, b]) => pine(x, b, 0.85, p.mid, p.midLine)).join('')}
  <path d="M0 330Q75 312 150 326T300 322V400H0Z" fill="${p.ground}" stroke="${p.midLine}" stroke-width="3"/>
  ${[[-8, 404, 1.7], [312, 402, 1.6], [104, 396, 1.05], [204, 400, 1.15]].map(([x, b, s]) => pine(x, b, s, p.near, p.nearLine)).join('')}
  <g fill="${p.bush}" stroke="${p.nearLine}" stroke-width="3"><path d="M40 400a16 16 0 0 1 22-20a14 14 0 0 1 24 6a12 12 0 0 1 10 14z"/><path d="M236 400a14 14 0 0 1 20-18a13 13 0 0 1 22 8a10 10 0 0 1 6 10z"/></g>
</svg>`;
const NIGHT = forest({ sky: '#0f1a36', far: '#132244', farLine: '#132244', mid: '#0d1830', midLine: '#0d1830', near: '#08101f', nearLine: '#08101f', ground: '#0b1428', bush: '#0a1324',
  stars: [[40, 30], [96, 62], [150, 22], [204, 50], [60, 110], [180, 120], [120, 150]].map(([x, y], i) => `<circle class="star" cx="${x}" cy="${y}" r="${i % 3 ? 1.4 : 2}" fill="#cfd8ff" style="animation-delay:${-i * 0.7}s"/>`).join('') });
const LIT = forest({ sky: '#57806a', far: '#5f8f70', farLine: '#4b7a5d', mid: '#3f8a5a', midLine: O, near: '#2f7d50', nearLine: O, ground: '#7a9b52', bush: '#4f9a5c' });
const MOON = `<svg viewBox="0 0 40 40"><mask id="dark-moon"><rect width="40" height="40" fill="#fff"/><circle cx="27" cy="14" r="12"/></mask>
  <circle cx="20" cy="20" r="15" fill="#fff3b8" mask="url(#dark-moon)"/></svg>`;
// Torch pointing up; it turns about the bottom centre of its 40×84 box, the lens is 76 above that.
const TORCH = `<svg viewBox="0 0 40 84"><g stroke="${O}" stroke-width="3" stroke-linejoin="round">
  <rect x="12" y="30" width="16" height="50" rx="6" fill="#4a5ea8"/><path d="M15 44h10M15 62h10M15 68h10" stroke="#33467f" stroke-linecap="round"/>
  <circle cx="20" cy="52" r="3.5" fill="#ff5b4d" stroke-width="2"/>
  <path d="M5 8h30l-5 24H10z" fill="#8fa3d8"/><path d="M9 12l4 18" stroke="#c8d4f2" stroke-width="3" stroke-linecap="round" fill="none"/>
  <ellipse cx="20" cy="8" rx="15" ry="4.5" fill="#fff6c8"/></g></svg>`;
// Outside the light every animal is the same dark blob with a pair of shining eyes: it moves, but what is it?
const EYES = `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="56" rx="36" ry="32" fill="#050a16" opacity=".75"/>
  <g class="eyes" fill="#ffe9a0"><ellipse cx="38" cy="52" rx="6" ry="7"/><ellipse cx="62" cy="52" rx="6" ry="7"/></g></svg>`;
const LENS = 76, LIFT = 52; // on touch the light sits above the fingertip so the finger does not hide it

const thumbOwl = sprite('owl').replace(/^<svg[^>]*>|<\/svg>$/g, '');
const thumbBeam = beam(37, 70, 58, 44, 24).join('L');
const THUMB = `<svg viewBox="0 0 100 100"><clipPath id="dark-thumb"><rect width="100" height="100" rx="18"/></clipPath><g clip-path="url(#dark-thumb)">
  <rect width="100" height="100" fill="#0f1a36"/><circle cx="22" cy="20" r="9" fill="#fff3b8"/><circle cx="27" cy="16" r="8" fill="#0f1a36"/>
  ${pine(88, 106, 1.05, '#08101f', '#08101f')}
  <path d="M37 70L${thumbBeam}Z" fill="#ffe08a" opacity=".4"/>
  <circle cx="58" cy="44" r="24" fill="#57806a" stroke="#ffe08a" stroke-width="3"/>
  <g transform="translate(41 27) scale(.34)">${thumbOwl}</g>
  <g transform="rotate(40 14 98)" stroke="${O}" stroke-width="3" stroke-linejoin="round"><rect x="8" y="72" width="12" height="30" rx="4" fill="#4a5ea8"/>
  <path d="M4 62h20l-4 12H8z" fill="#8fa3d8"/><ellipse cx="14" cy="62" rx="10" ry="3" fill="#fff6c8"/></g></g></svg>`;

export default {
  id: 'dark', cat: 'intuition', name: '손전등 숲', who: 'raccoon',
  thumb: THUMB,
  desc: '어둠 속 동물을 비춰 보고 가장 많은 동물 고르기',
  line: '손가락으로 숲을 비춰 봐!<br>가장 많은 동물은?', hint: '그림자만 보이는 동물을 손전등으로 비춰 봐요',
  round(r) {
    const m = make(r.level, r.rng);
    const box = h('div.dark');
    const night = h('div.layer.night', { html: NIGHT });
    const lit = h('div.layer.lit', { html: LIT });
    const cone = h('div.layer.cone', { html: '<svg><path fill="url(#dark-beam)"/><defs><linearGradient id="dark-beam" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff3b8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe08a" stop-opacity=".12"/></linearGradient></defs></svg>' });
    const path = cone.querySelector('path'), glow = cone.querySelector('linearGradient');
    const ring = h('div.ring'), torch = h('div.torch', { html: TORCH });
    box.append(night, cone, lit, ring, torch, h('div.moon', { html: MOON }));
    r.stage.append(h('div.q', { html: '가장 <b>많은</b> 동물은?' }), box);

    const buttons = {};
    // Answer: freeze, light the whole forest, show how many of each there were.
    const answer = (k, b) => {
      if (!r.live) return;
      box.classList.add('reveal');
      box.style.setProperty('--dark-r', `${Math.hypot(W, H)}px`);
      m.kinds.forEach((kind, i) => buttons[kind].append(h('i.cnt', {}, `×${m.counts[i]}`)));
      buttons[m.answer].classList.add('ans');
      if (k === m.answer) r.right();
      else { b.classList.add('bad'); r.wrong(); }
    };
    for (const k of shuffle(r.rng, m.kinds)) r.pad.append(buttons[k] = btn(sprite(k, 40), (b) => answer(k, b)));
    const W = box.clientWidth, H = box.clientHeight, S = 38, R = m.light; // measured once the answer pad takes its room

    const walkers = shuffle(r.rng, m.kinds.flatMap((k, i) => Array(m.counts[i]).fill(k))).map((k) => {
      const shadow = h('div.walker', { html: EYES, style: { '--blink': `${-r.rng() * 4}s` } }), body = h('div.walker', { html: sprite(k, S) });
      night.append(shadow); lit.append(body);
      const a = r.rng() * Math.PI * 2;
      return { els: [shadow, body], x: r.rng() * (W - S), y: r.rng() * (H - S), vx: Math.cos(a) * m.speed, vy: Math.sin(a) * m.speed, ph: r.rng() * 6 };
    });

    const px = W / 2, py = H + 4; // where the torch turns
    let lx = W / 2, ly = H * 0.45, touched = false;
    const aim = (e) => {
      const b = box.getBoundingClientRect();
      lx = Math.max(0, Math.min(W, e.clientX - b.left));
      ly = Math.max(0, Math.min(H, e.clientY - b.top - (e.pointerType === 'touch' ? LIFT : 0)));
    };
    box.addEventListener('pointerdown', (e) => {
      try { box.setPointerCapture(e.pointerId); } catch { /* synthetic events have no live pointer */ }
      touched = true; aim(e);
      ring.classList.remove('on'); void ring.offsetWidth; ring.classList.add('on');
    });
    box.addEventListener('pointermove', (e) => touched && aim(e));
    box.style.setProperty('--dark-r', `${R}px`);

    r.frame((dt, t) => {
      for (const w of walkers) {
        w.x += w.vx * dt; w.y += w.vy * dt;
        if (w.x < 0 || w.x > W - S) { w.vx *= -1; w.x = Math.max(0, Math.min(W - S, w.x)); }
        if (w.y < 0 || w.y > H - S) { w.vy *= -1; w.y = Math.max(0, Math.min(H - S, w.y)); }
        const hop = -Math.abs(Math.sin(t / 140 + w.ph)) * 3;
        const tf = `translate(${w.x}px, ${w.y + hop}px) scaleX(${w.vx < 0 ? -1 : 1})`;
        w.els[0].style.transform = w.els[1].style.transform = tf;
      }
      if (!touched) { lx = W / 2 + Math.sin(t / 900) * W * 0.28; ly = H * 0.45 + Math.sin(t / 600) * H * 0.12; } // sway until the first touch
      const turn = Math.max(-1.2, Math.min(1.2, Math.atan2(lx - px, py - ly)));
      const tx = px + LENS * Math.sin(turn), ty = py - LENS * Math.cos(turn);
      box.style.setProperty('--lx', `${lx}px`);
      box.style.setProperty('--ly', `${ly}px`);
      torch.style.transform = `translate(${px - 20}px, ${py - 84}px) rotate(${turn}rad)`;
      const edge = beam(tx, ty, lx, ly, R);
      path.setAttribute('d', edge ? `M${tx} ${ty}L${edge[0]}L${lx} ${ly}L${edge[1]}Z` : '');
      for (const [k, v] of Object.entries({ x1: tx, y1: ty, x2: lx, y2: ly })) glow.setAttribute(k, v);
    });
  },
};
