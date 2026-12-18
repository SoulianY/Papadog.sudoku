// 직감 · 두더지 짝꿍: moles pop up holding pictures; tap only the ones holding the target picture.
import { h, onTap } from '../ui.js';
import { sprite, SPRITES, THINGS, ANIMALS } from '../art.js';
import { pick, sample, int } from '../rand.js';

const TARGETS = 6; // target moles per round

export function make(level, rng) {
  const target = pick(rng, [...THINGS, ...ANIMALS]);
  // Higher levels add look-alikes: pictures that share a colour or kind with the target.
  const near = [...THINGS, ...ANIMALS].filter((id) => id !== target && SPRITES[id].tags.some((t) => SPRITES[target].tags.includes(t)));
  const far = [...THINGS, ...ANIMALS].filter((id) => id !== target && !near.includes(id));
  const nNear = Math.min(near.length, Math.floor(level / 3));
  const decoys = [...sample(rng, near, nNear), ...sample(rng, far, 2 + Math.floor(level / 4))];
  return {
    target, decoys,
    up: Math.max(650, 1500 - 85 * level), // ms a mole stays up
    gap: Math.max(330, 900 - 55 * level), // ms between pop-ups
    odds: 0.45, // chance a pop-up holds the target
  };
}

export default {
  id: 'mole', cat: 'intuition', name: '두더지 짝꿍', who: 'cat',
  thumb: sprite('apple'),
  desc: '보기와 같은 그림을 든 두더지만 톡',
  line: '보기 그림을 든 두더지만<br>빨리 톡!', hint: '엉뚱한 두더지를 누르면 레벨이 내려가요',
  round(r) {
    const m = make(r.level, r.rng);
    const field = h('div.holes');
    const holes = Array.from({ length: 6 }, () => {
      const item = h('div.mole-item');
      const hole = h('div.hole', {}, h('div.mole', {}, h('img', { src: 'img/s/mole.png', alt: '', draggable: 'false' }), item));
      return { hole, item, up: false, kind: null };
    });
    r.stage.append(h('div.q', { html: `TARGET: ${sprite(m.target, 30)} <b>${SPRITES[m.target].name}</b>` }), field);
    // Two columns, three rows of mole units (the picture is 266×216), as big as the board allows.
    const w = Math.floor(Math.min(field.clientWidth / 2 - 8, ((field.clientHeight / 3 - 6) * 266) / 216));
    field.style.gridTemplateColumns = `repeat(2, ${w}px)`;
    field.style.gridAutoRows = `${Math.floor((w * 216) / 266)}px`;
    field.append(...holes.map((x) => x.hole));
    let shown = 0;
    const down = (x) => { x.up = false; x.hole.classList.remove('up', 'good', 'bad'); };
    holes.forEach((x) => onTap(x.hole, () => {
      if (!x.up || !r.live) return;
      if (x.kind === m.target) { r.hit(0.4); x.hole.classList.add('good'); x.up = false; r.after(250, () => down(x)); }
      else { r.miss(); x.hole.classList.add('bad'); x.up = false; r.after(300, () => down(x)); }
    }));
    const popUp = () => {
      const free = holes.filter((x) => !x.up && !x.hole.classList.contains('up'));
      if (free.length && shown < TARGETS) {
        const x = pick(r.rng, free);
        x.kind = r.rng() < m.odds ? m.target : pick(r.rng, m.decoys);
        if (x.kind === m.target) shown++;
        x.item.innerHTML = sprite(x.kind, w * 0.3);
        x.up = true;
        x.hole.classList.add('up');
        r.after(m.up, () => { if (x.up) down(x); });
      }
      if (shown < TARGETS) r.after(m.gap + int(r.rng, 0, 200), popUp);
      else r.after(m.up + 200, () => r.next());
    };
    r.after(400, popUp);
  },
};
