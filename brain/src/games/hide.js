// 기억 · 카드 속 동물: remember where the animals are before the cards turn over, then find the one asked for.
// Board: 2 rows of 3 cards (levels 1–2) or 4 cards; the bar under it counts down the time to look.
import { h, josa, onTap } from '../ui.js';
import { sprite, SPRITES, ANIMALS } from '../art.js';
import { pick, shuffle } from '../rand.js';

export function make(level, rng) {
  const cols = level < 3 ? 3 : 4;
  const target = pick(rng, ANIMALS);
  const rest = shuffle(rng, ANIMALS.filter((a) => a !== target));
  return { cards: shuffle(rng, [target, ...rest.slice(0, 2 * cols - 1)]), target, cols, show: Math.max(900, 2700 - 170 * level) };
}

export default {
  id: 'hide', cat: 'memory', name: '카드 속 동물', who: 'raccoon',
  thumb: '<img src="img/s/card-back.png" alt="">',
  desc: '잠깐 본 카드 속 동물의 자리 찾기',
  line: '동물들 자리를 기억해!<br>곧 카드가 뒤집혀', hint: '물어보는 동물은 한 마리뿐이에요',
  round(r) {
    const m = make(r.level, r.rng);
    const q = h('div.q', {}, '잘 봐 둬!');
    const size = m.cols === 3 ? 74 : 62;
    const cards = m.cards.map((id) => h('div.mcard.open', { style: { width: `${size}px`, height: `${size * 1.42}px` }, html: sprite(id, size * 0.7) }));
    const timer = h('div.hide-time', {}, h('i', { style: { animationDuration: `${m.show}ms` } }));
    r.stage.append(q, h('div.mcards', { style: { gridTemplateColumns: `repeat(${m.cols}, ${size}px)` } }, cards), timer);
    let picked = false;
    r.after(m.show, () => {
      cards.forEach((c) => c.classList.remove('open'));
      timer.classList.add('hide-done');
      q.innerHTML = `${sprite(m.target, 30)}<span><b>${josa(SPRITES[m.target].name, '은', '는')}</b> 어디?</span>`;
      q.classList.add('ask');
      cards.forEach((c, i) => onTap(c, () => {
        if (!r.live || picked) return;
        picked = true;
        c.classList.add('open');
        if (m.cards[i] === m.target) r.right();
        else { cards[m.cards.indexOf(m.target)].classList.add('open', 'hint'); r.wrong(); }
      }));
    });
  },
};
