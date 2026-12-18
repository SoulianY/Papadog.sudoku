// 분석 · 주제 골라 담기: pictures fall; tap only the ones that fit the topic before they drop away.
import { h, onTap, josa } from '../ui.js';
import { sprite, THINGS, ANIMALS } from '../art.js';
import { pick, int, shuffle } from '../rand.js';

export const TOPICS = [
  { name: '과일', ids: ['apple', 'strawberry', 'watermelon', 'banana', 'grape'] },
  { name: '동물', ids: ANIMALS },
  { name: '빨간 것', ids: ['apple', 'strawberry', 'car', 'helicopter'] },
  { name: '노란 것', ids: ['banana', 'star', 'bell', 'key', 'bee'] },
  { name: '하늘을 나는 것', ids: ['owlet', 'eagle', 'pigeon', 'bee', 'helicopter'] },
];
const ALL = [...THINGS, ...ANIMALS];

export function make(level, rng) {
  const topic = pick(rng, TOPICS);
  // 3–6 of the 10 pictures fit the topic.
  const fit = int(rng, 3, 6);
  const items = shuffle(rng, Array.from({ length: 10 }, (_, i) => (i < fit ? pick(rng, topic.ids) : pick(rng, ALL.filter((id) => !topic.ids.includes(id))))));
  return { topic, items, speed: 80 + 14 * level, gap: Math.max(380, 900 - 50 * level) };
}

export default {
  id: 'sort', cat: 'analysis', name: '주제 골라 담기', who: 'cat',
  thumb: sprite('banana'),
  desc: '떨어지는 그림 중 주제에 맞는 것만 톡',
  line: '주제에 맞는 그림만<br>떨어지기 전에 톡!', hint: '맞는 그림을 놓쳐도 안 돼요',
  round(r) {
    const m = make(r.level, r.rng);
    const box = h('div.fall');
    r.stage.append(h('div.q', { html: `<b>${josa(m.topic.name, '을', '를')}</b> 골라!` }), box);
    const W = box.clientWidth, H = box.clientHeight, S = 44, lanes = Math.max(3, Math.floor(W / 70));
    const live = [];
    let made = 0;
    const spawn = () => {
      const id = m.items[made++];
      const el = h('div.faller', { html: sprite(id, S) });
      const it = { id, el, y: -S - 12, ok: m.topic.ids.includes(id) };
      el.style.left = `${(int(r.rng, 0, lanes - 1) + 0.5) * (W / lanes) - S / 2}px`;
      onTap(el, () => {
        if (!r.live || it.gone) return;
        it.gone = true;
        el.classList.add(it.ok ? 'good' : 'bad');
        it.ok ? r.hit(0.35) : r.miss();
        r.after(200, () => el.remove());
      });
      box.append(el);
      live.push(it);
      if (made < m.items.length) r.after(m.gap + int(r.rng, 0, 250), spawn);
    };
    spawn();
    r.frame((dt) => {
      for (const it of live) {
        if (it.gone) continue;
        it.y += m.speed * dt;
        it.el.style.transform = `translateY(${it.y}px)`;
        if (it.y > H) { it.gone = true; it.el.remove(); if (it.ok) r.miss(); }
      }
      if (made === m.items.length && live.every((it) => it.gone)) { r.after(250, () => r.next()); return false; }
    });
  },
};
