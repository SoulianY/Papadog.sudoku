// 분석 · 주제 골라 담기: picture cards fall; tap (or flick up) only the ones that fit the topic.
// Picked cards fly down into the tray: right ones fill its slots, wrong ones drop in the red bin,
// and a right card that falls past marks its slot as missed.
import { h, josa } from '../ui.js';
import { sprite, ANIMALS } from '../art.js';
import { pick, int, shuffle } from '../rand.js';

export const TOPICS = [
  { name: '과일', ids: ['apple', 'banana', 'cherry', 'grape'] },
  { name: '동물', ids: ANIMALS },
  { name: '빨간 것', ids: ['apple', 'cherry', 'heart'] },
  { name: '노란 것', ids: ['banana', 'star', 'bell', 'chick'] },
  { name: '물에 사는 것', ids: ['fish', 'frog'] },
];
const ALL = ['apple', 'banana', 'cherry', 'grape', 'star', 'bell', 'heart', ...ANIMALS];

export function make(level, rng) {
  const topic = pick(rng, TOPICS);
  // 3–6 of the 10 pictures fit the topic.
  const fit = int(rng, 3, 6);
  const items = shuffle(rng, Array.from({ length: 10 }, (_, i) => (i < fit ? pick(rng, topic.ids) : pick(rng, ALL.filter((id) => !topic.ids.includes(id))))));
  return { topic, items, fit, speed: 80 + 14 * level, gap: Math.max(380, 900 - 50 * level) };
}

const O = '#2a1d48';
const inner = (id) => sprite(id).replace(/^<svg[^>]*>|<\/svg>$/g, '');
const card = (id, x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})">
  <rect x="-19" y="-19" width="38" height="38" rx="8" fill="#fffaf0" stroke="${O}" stroke-width="3.5"/>
  <g transform="translate(-15 -15) scale(.3)">${inner(id)}</g></g>`;
const THUMB = `<svg viewBox="0 0 100 100">
  ${card('frog', 72, 38, 12)}${card('banana', 30, 32, -10)}
  <circle cx="14" cy="15" r="8" fill="#46e08a" stroke="${O}" stroke-width="3"/>
  <path d="M10 15.5l3 3 5-6" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="6" y="66" width="88" height="28" rx="10" fill="#ffe3a3" stroke="${O}" stroke-width="3.5"/>
  <rect x="13" y="72" width="20" height="16" rx="5" fill="#bff0d2" stroke="${O}" stroke-width="2.5"/>
  <path d="M17.5 80l4 4 7.5-8" fill="none" stroke="#1f8a4c" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="39" y="72" width="20" height="16" rx="5" fill="#fff" stroke="#c79a4a" stroke-width="2.5" stroke-dasharray="4 3"/>
  <rect x="67" y="72" width="20" height="16" rx="5" fill="#ffd2cc" stroke="${O}" stroke-width="2.5"/>
  <path d="M73 76l8 8m0-8l-8 8" stroke="#d63a2c" stroke-width="3.5" stroke-linecap="round"/></svg>`;
const CHECK = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#46e08a" stroke="${O}" stroke-width="2.5"/><path d="M7 12.5l3.5 3.5L17 9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const CROSS = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ff5b4d" stroke="${O}" stroke-width="2.5"/><path d="M8 8l8 8m0-8l-8 8" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
const BIN = `<svg viewBox="0 0 24 24"><path d="M5 8h14l-1.5 12a2 2 0 0 1-2 1.8h-7a2 2 0 0 1-2-1.8z" fill="#ff8a7d" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><rect x="3.5" y="4.5" width="17" height="3.5" rx="1.5" fill="#ff5b4d" stroke="${O}" stroke-width="2"/><path d="M10 11v7m4-7v7" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/></svg>`;

export default {
  id: 'sort', cat: 'analysis', name: '주제 골라 담기', who: 'cat',
  thumb: THUMB,
  desc: '떨어지는 그림 중 주제에 맞는 것만 톡',
  line: '주제에 맞는 그림만<br>톡 누르거나 위로 휙!', hint: '맞는 그림을 놓쳐도 안 돼요',
  round(r) {
    const m = make(r.level, r.rng);
    const box = h('div.sort-fall');
    const slots = Array.from({ length: m.fit }, () => h('i.sort-slot'));
    const count = h('b');
    const bin = h('div.sort-bin', { html: BIN }, count);
    const tray = h('div.sort-tray', {}, h('div.sort-slots', { style: { gridTemplateColumns: `repeat(${m.fit}, minmax(0, 46px))` } }, slots), bin);
    r.stage.append(h('div.q', { html: `<b>${josa(m.topic.name, '을', '를')}</b> 골라!` }), box, tray);
    const W = box.clientWidth, H = box.clientHeight, S = 68, lanes = Math.max(3, Math.floor(W / 84));
    const live = [];
    let made = 0, filled = 0, wrong = 0;

    // A slot is taken when the card is picked (or lost) and painted when it lands.
    const paint = (s, id, ok) => {
      s.innerHTML = sprite(id) + (ok ? '' : CROSS);
      s.className = `sort-slot ${ok ? 'sort-got' : 'sort-lost'}`;
    };
    // Fly a picked card from where it is to the middle of a tray target, then run done().
    const fly = (it, to, done) => {
      const a = box.getBoundingClientRect(), t = to.getBoundingClientRect();
      const tx = t.left + t.width / 2 - a.left - S / 2, ty = t.top + t.height / 2 - a.top - S / 2;
      it.el.classList.add('sort-picked');
      it.el.animate([
        { transform: `translate(${it.x}px, ${it.y}px) rotate(${it.rot}deg) scale(1)` },
        { transform: `translate(${it.x}px, ${it.y - 26}px) rotate(0deg) scale(1.18)`, offset: 0.3 },
        { transform: `translate(${tx}px, ${ty}px) rotate(0deg) scale(0.4)`, opacity: 0.9 },
      ], { duration: 520, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
      r.after(520, () => { it.el.remove(); done(); });
    };
    const burst = (it) => {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2, d = 34 + int(r.rng, 0, 14);
        const p = h('i.sort-spark', { style: { left: `${it.x + S / 2}px`, top: `${it.y + S / 2}px` } });
        box.append(p);
        p.animate([{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
          { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(0.3)`, opacity: 0 }],
        { duration: 420, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => p.remove();
      }
    };
    const choose = (it) => {
      if (!r.live || it.gone) return;
      it.gone = true;
      it.el.insertAdjacentHTML('beforeend', `<span class="sort-mark">${it.ok ? CHECK : CROSS}</span>`);
      if (it.ok) {
        r.hit(0.35);
        burst(it);
        const s = slots[filled++];
        fly(it, s, () => paint(s, it.id, true));
      } else {
        r.miss();
        it.el.classList.add('sort-bad');
        r.after(260, () => fly(it, bin, () => { count.textContent = ++wrong; bin.classList.remove('sort-bump'); void bin.offsetWidth; bin.classList.add('sort-bump'); }));
      }
    };

    // Tap a card, or flick up from on or just below it.
    const hitAt = (x, y, below) => {
      const a = box.getBoundingClientRect();
      x -= a.left; y -= a.top;
      let best = null, bd = Infinity;
      for (const it of live) {
        if (it.gone) continue;
        const dx = Math.abs(x - (it.x + S / 2)), dy = y - (it.y + S / 2);
        if (dx > S / 2 + 10 || dy < -S / 2 - 10 || dy > S / 2 + 10 + below) continue;
        const d = dx + Math.abs(dy);
        if (d < bd) { bd = d; best = it; }
      }
      return best;
    };
    let start = null;
    box.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const it = hitAt(e.clientX, e.clientY, 0);
      if (it) { start = null; choose(it); } else start = { x: e.clientX, y: e.clientY };
    });
    box.addEventListener('pointermove', (e) => {
      if (!start) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (dy > -28 || Math.abs(dx) > -dy) return;
      const it = hitAt(start.x, start.y, 90);
      start = null;
      if (it) choose(it);
    });
    const stop = () => { start = null; };
    box.addEventListener('pointerup', stop);
    box.addEventListener('pointercancel', stop);

    const spawn = () => {
      const id = m.items[made++];
      const el = h('div.sort-faller', { html: sprite(id, 52) });
      const it = { id, el, x: (int(r.rng, 0, lanes - 1) + 0.5) * (W / lanes) - S / 2, y: -S - 12, rot: 0,
        sway: int(r.rng, 0, 628) / 100, ok: m.topic.ids.includes(id) };
      box.append(el);
      live.push(it);
      if (made < m.items.length) r.after(m.gap + int(r.rng, 0, 250), spawn);
    };
    spawn();
    r.frame((dt, t) => {
      for (const it of live) {
        if (it.gone) continue;
        it.y += m.speed * dt;
        it.rot = 7 * Math.sin(t / 420 + it.sway);
        it.el.style.transform = `translate(${it.x}px, ${it.y}px) rotate(${it.rot}deg)`;
        if (it.y > H) { it.gone = true; it.el.remove(); if (it.ok) { paint(slots[filled++], it.id, false); r.miss(); } }
      }
      if (made === m.items.length && live.every((it) => it.gone)) { r.after(900, () => r.next()); return false; }
    });
  },
};
