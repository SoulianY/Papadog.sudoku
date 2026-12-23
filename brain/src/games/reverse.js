// 기억 · 거꾸로 따라쟁이: pictures (each with its own sound) flip up one by one on a row of cards;
// tap them back in reverse order, turning the cards over again from the right end.
import { h, btn, tone } from '../ui.js';
import { sprite, THINGS } from '../art.js';
import { pick, sample, shuffle } from '../rand.js';

const NOTES = [523, 587, 659, 784, 880, 1047];

export function make(level, rng) {
  const pool = sample(rng, THINGS, 6);
  const len = Math.min(7, 2 + Math.ceil(level / 2));
  const seq = [];
  while (seq.length < len) { const id = pick(rng, pool); if (id !== seq.at(-1)) seq.push(id); }
  return { pool, seq, answer: [...seq].reverse(), ms: Math.max(480, 820 - 35 * level) };
}

export default {
  id: 'reverse', cat: 'memory', name: '거꾸로 따라쟁이', who: 'raccoon',
  thumb: sprite('bell'),
  desc: '차례로 나온 그림과 소리를 거꾸로 누르기',
  line: '나온 순서를 기억했다가<br><b>거꾸로</b> 눌러!', hint: '그림마다 소리가 달라요',
  round(r) {
    const m = make(r.level, r.rng);
    const n = m.seq.length;
    const show = h('div.tilebox.showbox');
    const q = h('div.q', {}, '잘 보고 들어!');
    // The row of cards: each flips up in turn with its picture and sound, then back down.
    // Answers turn them over again from the right end.
    const slots = m.seq.map(() => h('div.slotbox'));
    const turn = (s, id, cls = '') => {
      s.innerHTML = id ? sprite(id, 30) : '';
      s.className = `slotbox ${cls}`;
      void s.offsetWidth;
      s.classList.add('rv-flip');
    };
    r.stage.append(q, show, h('div.slots', {}, slots));
    let phase = 'show';
    const got = [];
    const keys = shuffle(r.rng, m.pool).map((id) => {
      const b = btn(sprite(id, 46), () => {
        if (!r.live || phase !== 'input') return;
        const at = got.length, slot = n - 1 - at, ok = id === m.answer[at];
        tone(NOTES[m.pool.indexOf(id)]);
        got.push(id);
        turn(slots[slot], id, ok ? 'rv-ok' : 'rv-no');
        if (!ok) {
          // show what the row really was while the next round loads
          slots.forEach((s, i) => { if (i < slot) turn(s, m.seq[i], 'rv-peek'); });
          return r.wrong();
        }
        if (got.length === n) return r.right();
        slots[slot - 1].classList.add('rv-next');
      });
      b.disabled = true;
      return b;
    });
    r.pad.classList.add('grid3');
    r.pad.append(...keys);
    let i = 0;
    const next = () => {
      if (i === n) {
        phase = 'input';
        show.innerHTML = '';
        q.innerHTML = '이제 <b>거꾸로!</b>';
        slots[n - 1].classList.add('rv-next');
        keys.forEach((k) => { k.disabled = false; });
        return;
      }
      const s = slots[i], id = m.seq[i++];
      show.innerHTML = sprite(id, 84);
      turn(s, id, 'rv-show');
      tone(NOTES[m.pool.indexOf(id)]);
      r.after(m.ms * 0.75, () => { show.innerHTML = ''; turn(s, null); r.after(m.ms * 0.25, next); });
    };
    r.after(350, next);
  },
};
