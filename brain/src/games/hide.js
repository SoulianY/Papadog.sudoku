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

const O = '#2a1d48';
const EYE = `<svg viewBox="0 0 40 40" width="26" height="26"><path d="M3 20c8-11 26-11 34 0-8 11-26 11-34 0z" fill="#fff" stroke="${O}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="20" cy="20" r="6.5" fill="${O}"/><circle cx="22.5" cy="17.5" r="2.2" fill="#fff"/></svg>`;
const paw = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#ffd23f" stroke="${O}" stroke-width="3">
  <path d="M20 19c-6 0-11 6-11 11 0 4 3 6 6 5 2-1 3-1 5-1s3 0 5 1c3 1 6-1 6-5 0-5-5-11-11-11z"/>
  <ellipse cx="8.5" cy="15" rx="3.6" ry="4.6" transform="rotate(-20 8.5 15)"/><ellipse cx="15.5" cy="8" rx="3.8" ry="5"/>
  <ellipse cx="24.5" cy="8" rx="3.8" ry="5"/><ellipse cx="31.5" cy="15" rx="3.6" ry="4.6" transform="rotate(20 31.5 15)"/></g>`;
// Thumbnail: a face-down card and a turned card with the rabbit peeking out.
const THUMB = `<svg viewBox="0 0 100 100"><g transform="rotate(-12 28 52)"><rect x="5" y="19" width="46" height="64" rx="9" fill="#2c4a9a" stroke="${O}" stroke-width="4"/>
  <rect x="11" y="25" width="34" height="52" rx="6" fill="none" stroke="#7fa2f0" stroke-width="2"/>${paw(16, 39, 0.6)}</g>
  <g transform="rotate(9 70 50)"><rect x="45" y="16" width="50" height="68" rx="9" fill="#fdf8ec" stroke="${O}" stroke-width="4"/>
  ${sprite('rabbit', 44).replace('<svg', '<svg x="48" y="28"')}</g></svg>`;

export default {
  id: 'hide', cat: 'memory', name: '카드 속 동물', who: 'raccoon',
  thumb: THUMB,
  desc: '잠깐 본 카드 속 동물의 자리 찾기',
  line: '동물들 자리를 기억해!<br>곧 카드가 뒤집혀', hint: '물어보는 동물은 한 마리뿐이에요',
  round(r) {
    const m = make(r.level, r.rng);
    const q = h('div.q', { html: `${EYE}<span>잘 봐 둬!</span>` });
    const cards = m.cards.map((id, i) => h('div.hide-card.hide-open', { style: { '--i': i } },
      h('div.hide-in', {}, h('div.hide-face.hide-front', { html: sprite(id, 100) }), h('div.hide-face.hide-back'))));
    const fill = h('i', { style: { animationDuration: `${m.show}ms` } });
    const timer = h('div.hide-time', {}, fill);
    r.stage.append(h('div.hide-top', {}, q), h('div.hide-cards', { style: { '--cols': m.cols } }, cards), timer);
    let picked = false;
    r.after(m.show, () => {
      cards.forEach((c) => c.classList.remove('hide-open'));
      timer.classList.add('hide-done');
      q.innerHTML = `${sprite(m.target, 52)}<span><b>${josa(SPRITES[m.target].name, '은', '는')}</b> 어디?</span>`;
      q.classList.add('hide-ask');
      cards.forEach((c, i) => onTap(c, () => {
        if (!r.live || picked) return;
        picked = true;
        c.classList.add('hide-open');
        if (m.cards[i] === m.target) {
          c.classList.add('hide-good');
          c.append(...Array.from({ length: 6 }, (_, k) => h('i.hide-spark', { style: { '--a': `${k * 60 + 30}deg` } })));
          r.right();
        } else {
          c.classList.add('hide-bad');
          cards[m.cards.indexOf(m.target)].classList.add('hide-open', 'hide-hint');
          r.wrong();
        }
      }));
    });
  },
};
