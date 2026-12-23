// 직감 · 두더지 짝꿍: moles pop up holding pictures in a 2×3 field; tap only the ones holding the target
// picture. Tapping a decoy, or letting a target mole slip back down, counts as a miss.
import { h, onTap } from '../ui.js';
import { sprite, SPRITES, THINGS, ANIMALS } from '../art.js';
import { pick, sample, int } from '../rand.js';

const TARGETS = 4; // target moles per round
const W = 0.6; // points per caught target, as a share of a right answer
const O = '#2a1d48';

export function make(level, rng) {
  const target = pick(rng, [...THINGS, ...ANIMALS]);
  // Higher levels add look-alikes: pictures that share a colour or kind with the target.
  const near = [...THINGS, ...ANIMALS].filter((id) => id !== target && SPRITES[id].tags.some((t) => SPRITES[target].tags.includes(t)));
  const far = [...THINGS, ...ANIMALS].filter((id) => id !== target && !near.includes(id));
  const nNear = Math.min(near.length, Math.floor(level / 3));
  const decoys = [...sample(rng, near, nNear), ...sample(rng, far, 2 + Math.floor(level / 4))];
  return {
    target, decoys,
    up: Math.max(650, 1400 - 75 * level), // ms a mole stays up
    gap: Math.max(300, 700 - 45 * level), // ms between pop-ups
    odds: 0.5, // chance a pop-up holds the target
  };
}

// The mole's head (100×64 view box): eyes swap with the hole's state (open / bonked / cheeky).
const MOLE = `<svg class="mole-head" viewBox="0 0 100 64">
  <path d="M10 66V44C10 18 28 4 50 4s40 14 40 40v22z" fill="#9b6640" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M22 18c6-7 14-10 22-10" fill="none" stroke="#c48a5c" stroke-width="5" stroke-linecap="round"/>
  <ellipse cx="50" cy="46" rx="22" ry="15" fill="#f1c99c"/>
  <g class="eo"><circle cx="34" cy="30" r="5" fill="${O}"/><circle cx="36" cy="28" r="1.8" fill="#fff"/><circle cx="66" cy="30" r="5" fill="${O}"/><circle cx="68" cy="28" r="1.8" fill="#fff"/></g>
  <g class="ex" fill="none" stroke="${O}" stroke-width="3.5" stroke-linecap="round"><path d="M29 25l10 10M39 25l-10 10M61 25l10 10M71 25l-10 10"/></g>
  <g class="eg" fill="none" stroke="${O}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M28 32l6-5 6 5M60 32l6-5 6 5"/></g>
  <ellipse cx="24" cy="44" rx="6" ry="3.5" fill="#ff7aa8" opacity=".55"/><ellipse cx="76" cy="44" rx="6" ry="3.5" fill="#ff7aa8" opacity=".55"/>
  <ellipse cx="50" cy="40" rx="8" ry="6" fill="#ff8fb0" stroke="${O}" stroke-width="3"/>
  <path d="M43 50q3.5 4 7 0q3.5 4 7 0" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <path class="tongue" d="M46 52h8v4a4 4 0 0 1-8 0z" fill="#ff5b7a" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>
</svg>`;
// Dirt mound in two layers: the back (rim + dark opening) behind the mole, the front lip over it.
const BACK = `<svg class="mole-back" viewBox="0 0 160 52" preserveAspectRatio="none">
  <ellipse cx="80" cy="28" rx="76" ry="22" fill="#a8703f" stroke="${O}" stroke-width="4"/>
  <ellipse cx="80" cy="24" rx="54" ry="13" fill="#3a2230" stroke="${O}" stroke-width="4"/>
  <ellipse cx="80" cy="21" rx="44" ry="7" fill="#24142a"/></svg>`;
const FRONT = `<svg class="mole-front" viewBox="0 0 160 52" preserveAspectRatio="none">
  <path d="M4 28A76 22 0 0 0 156 28L134 24A54 13 0 0 1 26 24z" fill="#a8703f" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M30 36q50 14 100 0" fill="none" stroke="#c98d58" stroke-width="4" stroke-linecap="round"/></svg>`;

export default {
  id: 'mole', cat: 'intuition', name: '두더지 짝꿍', who: 'cat',
  thumb: `<svg viewBox="0 0 100 100">
    <ellipse cx="50" cy="84" rx="46" ry="13" fill="#a8703f" stroke="${O}" stroke-width="4"/>
    <ellipse cx="50" cy="81" rx="30" ry="7" fill="#3a2230" stroke="${O}" stroke-width="4"/>
    <path d="M28 82V64c0-14 10-22 22-22s22 8 22 22v18z" fill="#9b6640" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
    <ellipse cx="50" cy="72" rx="12" ry="8" fill="#f1c99c"/><circle cx="41" cy="60" r="3.4" fill="${O}"/><circle cx="59" cy="60" r="3.4" fill="${O}"/>
    <ellipse cx="50" cy="68" rx="5" ry="3.6" fill="#ff8fb0" stroke="${O}" stroke-width="2.5"/>
    <path d="M18 82A32 7 0 0 0 82 82" fill="#a8703f" stroke="${O}" stroke-width="4"/>
    <rect x="26" y="4" width="48" height="40" rx="9" fill="#fdf8ec" stroke="${O}" stroke-width="4"/>
    <g transform="translate(33 6) scale(.36)"><path d="M50 32C38 20 13 26 14 52c1 26 20 40 36 34 16 6 35-8 36-34 1-26-24-32-36-20z" fill="#ec4a32" stroke="${O}" stroke-width="8" stroke-linejoin="round"/><path d="M55 22c6-12 20-14 27-9-5 10-17 14-27 9z" fill="#58c561" stroke="${O}" stroke-width="7" stroke-linejoin="round"/></g>
    <ellipse cx="31" cy="44" rx="7" ry="5.5" fill="#9b6640" stroke="${O}" stroke-width="3.5"/><ellipse cx="69" cy="44" rx="7" ry="5.5" fill="#9b6640" stroke="${O}" stroke-width="3.5"/>
  </svg>`,
  desc: '보기와 같은 그림을 든 두더지만 톡',
  line: '보기 그림을 든 두더지만<br>빨리 톡!', hint: '엉뚱한 두더지를 누르거나 놓치면 레벨이 내려가요',
  round(r) {
    const m = make(r.level, r.rng);
    const holes = Array.from({ length: 6 }, () => {
      const item = h('div.mole-sign');
      const mole = h('div.mole-mole', {}, item, h('i.mole-paw'), h('i.mole-paw.r'), h('div', { html: MOLE }));
      const hole = h('div.mole-hole', { html: BACK }, h('div.mole-pit', {}, mole));
      hole.insertAdjacentHTML('beforeend', FRONT);
      return { hole, item, up: false, kind: null, id: 0 };
    });
    const slots = Array.from({ length: TARGETS }, () => h('i.mole-slot'));
    let shown = 0, caught = 0, lost = 0;
    r.stage.append(
      h('div.mole-top', {}, h('div.mole-target', { html: sprite(m.target, 50) }), h('div.q', {}, '이 그림만 톡!')),
      h('div.mole-field', {}, holes.map((x) => x.hole)),
      h('div.mole-tally', {}, slots));
    const down = (x) => { x.up = false; x.hole.classList.remove('up', 'good', 'bad'); };
    // Sparks and a "+N" rising from the tapped hole; they remove themselves.
    const burst = (x, text, cls) => {
      const bits = [h(`b.mole-plus.${cls}`, {}, text)];
      if (cls === 'good') for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + r.rng() * 0.5, d = 44 + r.rng() * 22;
        bits.push(h('i.mole-spark', { style: { '--dx': `${Math.cos(a) * d}px`, '--dy': `${Math.sin(a) * d - 20}px`, '--c': ['#ffd23f', '#46e08a', '#ff8ad8', '#fff'][i % 4] } }));
      }
      bits.forEach((b) => { b.addEventListener('animationend', () => b.remove()); x.hole.append(b); });
    };
    // Each pop-up gets its own number, so a timer left over from an earlier mole in the same hole
    // never pulls a newer one down. The round ends once every target mole is caught or gone.
    let pops = 0;
    const settle = () => { if (caught + lost === TARGETS) r.after(350, () => r.next()); };
    holes.forEach((x) => onTap(x.hole, () => {
      if (!x.up || !r.live) return;
      x.up = false;
      const id = x.id, later = (ms) => r.after(ms, () => { if (x.id === id) down(x); });
      if (x.kind === m.target) {
        r.hit(W);
        slots[caught + lost].className = 'mole-slot got';
        slots[caught + lost].innerHTML = sprite(m.target, 22);
        caught++;
        x.hole.classList.add('good');
        burst(x, `+${Math.max(1, Math.round(10 * W * r.level))}`, 'good');
        later(260);
        settle();
      } else {
        r.miss();
        x.hole.classList.add('bad');
        burst(x, '앗!', 'bad');
        later(380);
      }
    }));
    const popUp = () => {
      const free = holes.filter((x) => !x.up && !x.hole.classList.contains('up'));
      if (free.length) {
        const x = pick(r.rng, free), id = x.id = ++pops;
        x.kind = r.rng() < m.odds ? m.target : pick(r.rng, m.decoys);
        if (x.kind === m.target) shown++;
        x.item.innerHTML = sprite(x.kind, 40);
        x.up = true;
        x.hole.classList.add('up');
        r.after(m.up, () => {
          if (x.id !== id || !x.up) return;
          down(x);
          if (x.kind === m.target) { r.miss(); slots[caught + lost].className = 'mole-slot lost'; lost++; settle(); }
        });
      }
      if (shown < TARGETS) r.after(m.gap + int(r.rng, 0, 150), popUp);
    };
    r.after(400, popUp);
  },
};
