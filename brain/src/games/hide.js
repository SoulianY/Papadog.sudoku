// 기억 · 카드 속 동물: remember where the animals are before the cards turn over, then find the one asked for.
import { h, josa } from '../ui.js';
import { sprite, SPRITES, ANIMALS } from '../art.js';
import { pick, shuffle } from '../rand.js';

export function make(level, rng) {
  const n = level < 3 ? 6 : level < 6 ? 8 : 12;
  const target = pick(rng, ANIMALS);
  const rest = ANIMALS.filter((a) => a !== target);
  const cards = shuffle(rng, [target, ...Array.from({ length: n - 1 }, (_, i) => (i < rest.length ? rest[i] : pick(rng, rest)))]);
  return { cards, target, cols: n === 6 ? 3 : 4, show: Math.max(900, 2700 - 170 * level) };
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
    r.stage.append(q, h('div.mcards', { style: { gridTemplateColumns: `repeat(${m.cols}, ${size}px)` } }, cards));
    r.after(m.show, () => {
      cards.forEach((c) => c.classList.remove('open'));
      q.innerHTML = `${sprite(m.target, 30)}<span><b>${josa(SPRITES[m.target].name, '은', '는')}</b> 어디?</span>`;
      q.classList.add('ask');
      cards.forEach((c, i) => c.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (!r.live) return;
        c.classList.add('open');
        if (m.cards[i] === m.target) r.right();
        else { cards[m.cards.indexOf(m.target)].classList.add('open', 'hint'); r.wrong(); }
      }));
    });
  },
};
