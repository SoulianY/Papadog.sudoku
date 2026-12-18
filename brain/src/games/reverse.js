// 기억 · 거꾸로 따라쟁이: pictures (each with its own sound) appear one by one; tap them back in reverse order.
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
    const show = h('div.tilebox.px.showbox');
    const q = h('div.q', {}, '잘 보고 들어!');
    const slots = m.seq.map(() => h('div.slotbox.px'));
    r.stage.append(q, show, h('div.slots', {}, slots));
    const keys = shuffle(r.rng, m.pool).map((id) => {
      const b = btn(sprite(id, 34), () => {
        if (!r.live || keys[0].disabled) return;
        const at = got.length;
        tone(NOTES[m.pool.indexOf(id)]);
        slots[at].innerHTML = sprite(id, 28);
        got.push(id);
        if (id !== m.answer[at]) return r.wrong();
        if (got.length === m.answer.length) r.right();
      });
      b.disabled = true;
      return b;
    });
    const got = [];
    r.pad.classList.add('grid3');
    r.pad.append(...keys);
    let i = 0;
    const next = () => {
      if (i === m.seq.length) {
        show.innerHTML = '';
        q.innerHTML = '이제 <b>거꾸로!</b>';
        keys.forEach((k) => { k.disabled = false; });
        return;
      }
      const id = m.seq[i++];
      show.innerHTML = sprite(id, 84);
      tone(NOTES[m.pool.indexOf(id)]);
      r.after(m.ms * 0.75, () => { show.innerHTML = ''; r.after(m.ms * 0.25, next); });
    };
    r.after(350, next);
  },
};
