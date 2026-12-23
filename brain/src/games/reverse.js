// 기억 · 거꾸로 따라쟁이: pictures (each with its own sound) flip up one by one on a row of cards;
// tap them back in reverse order. Each tap turns the cards over from the right end, so you see
// at once whether the reversed sequence matches.
import { h, btn, tone } from '../ui.js';
import { sprite, THINGS } from '../art.js';
import { pick, sample, shuffle } from '../rand.js';

const NOTES = [523, 587, 659, 784, 880, 1047];
const O = '#2a1d48';

export function make(level, rng) {
  const pool = sample(rng, THINGS, 6);
  const len = Math.min(7, 2 + Math.ceil(level / 2));
  const seq = [];
  while (seq.length < len) { const id = pick(rng, pool); if (id !== seq.at(-1)) seq.push(id); }
  return { pool, seq, answer: [...seq].reverse(), ms: Math.max(480, 820 - 35 * level) };
}

// Two cards, the bell in front, and an arrow running back from right to left.
const nest = (id, x, y, s) => sprite(id).replace('<svg class="sprite"', `<svg x="${x}" y="${y}"`).replace(/width="\d+" height="\d+"/, `width="${s}" height="${s}"`);
const card = (x, y, rot, id) => `<g transform="rotate(${rot} ${x + 19} ${y + 25})"><rect x="${x}" y="${y}" width="38" height="50" rx="8" fill="#fdf8ec" stroke="${O}" stroke-width="4"/>${nest(id, x + 3, y + 9, 32)}</g>`;
const THUMB = `<svg viewBox="0 0 100 100">
  ${card(10, 38, -9, 'star')}${card(52, 38, 8, 'bell')}
  <path d="M74 30C66 12 34 12 26 28" fill="none" stroke="${O}" stroke-width="9" stroke-linecap="round"/>
  <path d="M74 30C66 12 34 12 26 28" fill="none" stroke="#f2b21b" stroke-width="4" stroke-linecap="round"/>
  <path d="M15 22l11 9 7-13z" fill="#f2b21b" stroke="${O}" stroke-width="4" stroke-linejoin="round"/></svg>`;

const SPEAKER = `<svg viewBox="0 0 24 24" width="24" height="24"><path d="M3 9h4l5-4v14l-5-4H3z" fill="#fff" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M16 8.5c2 2 2 5 0 7M19 6c3.5 3.5 3.5 8.5 0 12" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`;
const CHEVRON = '<svg viewBox="0 0 12 12" width="10" height="10"><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Restart a one-shot CSS animation class.
const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

export default {
  id: 'reverse', cat: 'memory', name: '거꾸로 따라쟁이', who: 'raccoon',
  thumb: THUMB,
  desc: '차례로 나온 그림과 소리를 거꾸로 누르기',
  line: '나온 순서를 기억했다가<br><b>거꾸로</b> 눌러!', hint: '그림마다 소리가 달라요',
  round(r) {
    const m = make(r.level, r.rng);
    const n = m.seq.length;
    // top: the banner with its audio bar (bars jump with each sound), then the order guide (steps joined by arrows)
    const eq = Array.from({ length: 5 }, () => h('i'));
    const say = h('span', {}, '잘 보고 들어!');
    const q = h('div.q.rv-q', {}, h('div.rv-audio', { html: SPEAKER }, h('div.rv-eq', {}, eq)), say);
    const steps = m.seq.map((_, i) => h('b', {}, i + 1));
    const guide = h('div.rv-guide', {}, steps.flatMap((s, i) => (i ? [h('span', { html: CHEVRON }), s] : [s])));
    const sound = (id) => {
      const p = m.pool.indexOf(id);
      tone(NOTES[p]);
      eq.forEach((b, i) => b.style.setProperty('--h', (0.35 + 0.65 * Math.abs(Math.sin(i * 1.7 + p * 0.9))).toFixed(2)));
      kick(q, 'sing');
    };

    // centre: the sequence cards, face down until shown
    const cards = m.seq.map(() => {
      const front = h('div.rv-face.rv-front'), el = h('div.rv-card', {}, h('div.rv-in', {}, front, h('div.rv-face.rv-back')));
      return { el, front };
    });
    const turn = (c, id, cls = '') => { c.front.innerHTML = sprite(id, 48); c.el.className = `rv-card up ${cls}`; };
    r.stage.append(q, guide, h('div.rv-cards', { style: { '--n': n } }, cards.map((c) => c.el)));

    // bottom: the six pictures to tap
    let phase = 'show';
    const got = [];
    const keys = shuffle(r.rng, m.pool).map((id) => {
      const b = btn(sprite(id, 40), () => {
        if (!r.live || phase !== 'input') return;
        const at = got.length, slot = n - 1 - at, ok = id === m.answer[at];
        got.push(id);
        sound(id);
        kick(b, ok ? 'rv-hit' : 'rv-bad');
        turn(cards[slot], id, ok ? 'ok' : 'no');
        steps[slot].className = ok ? 'ok' : 'no';
        if (!ok) {
          // show what the row really was while the next round loads
          cards.forEach((c, i) => { if (i < slot) { c.el.style.setProperty('--wait', `${(slot - 1 - i) * 50}ms`); turn(c, m.seq[i], 'peek'); } });
          tone(165, 240);
          return r.wrong();
        }
        if (got.length === n) { setTimeout(() => tone(1319, 140), 90); r.right(); return; }
        cards[slot - 1].el.classList.add('next');
      });
      b.disabled = true;
      return b;
    });
    r.pad.classList.add('grid3');
    r.pad.append(...keys);

    let i = 0;
    const next = () => {
      steps.forEach((s) => s.classList.remove('on'));
      if (i === n) {
        phase = 'input';
        say.innerHTML = '이제 <b>거꾸로!</b>';
        guide.classList.add('rev');
        cards[n - 1].el.classList.add('next');
        keys.forEach((k) => { k.disabled = false; });
        return;
      }
      const c = cards[i], id = m.seq[i];
      steps[i].classList.add('on');
      turn(c, id, 'show');
      sound(id);
      i++;
      r.after(m.ms * 0.75, () => { c.el.className = 'rv-card'; r.after(m.ms * 0.25, next); });
    };
    r.after(350, next);
  },
};
