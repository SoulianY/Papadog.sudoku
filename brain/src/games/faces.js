// 기억 · 창밖 얼굴: faces pass by a window; then pick the one that went by (or count who wore something).
import { h, btn } from '../ui.js';
import { face, FACE, FACE_KEYS } from '../art.js';
import { int, pick, shuffle } from '../rand.js';

const randomFace = (rng) => Object.fromEntries(FACE_KEYS.map((k) => [k, int(rng, 0, FACE[k].length - 1)]));
// Stored as indexes (0 = without); face() takes the values.
export const look = (f) => Object.fromEntries(FACE_KEYS.map((k) => [k, FACE[k][f[k]]]));
export const ASK = { glasses: '안경 쓴', hat: '모자 쓴', tie: '나비넥타이 맨' };

// No two faces on screen may look the same. Two faces look the same when the picture shows the same
// things: the animal and the painted glasses, cap colour and bow-tie colour. Every value of every
// feature is drawn where it can be seen (all 72 faces rendered at 64px differ by 60+ pixels).
export const looksSame = (a, b) => face(look(a)) === face(look(b));

export function make(level, rng) {
  const n = Math.min(8, 3 + Math.floor(level / 2));
  const fresh = (list, f) => !list.some((s) => looksSame(s, f));
  const seen = [];
  while (seen.length < n) { const f = randomFace(rng); if (fresh(seen, f)) seen.push(f); }
  const speed = 170 + 40 * level; // px per second
  if (level >= 4 && rng() < 0.5) {
    const feat = pick(rng, Object.keys(ASK));
    const count = seen.filter((f) => f[feat] !== 0).length;
    const choices = shuffle(rng, [...new Set([count, ...[count - 1, count + 1, count + 2, count - 2].filter((c) => c >= 0 && c <= n)])].slice(0, 4));
    return { seen, speed, kind: 'count', feat, answer: count, choices };
  }
  // Faces that did not pass (2, or 3 from level 6), each one or two features away from one that did.
  const k = level >= 6 ? 4 : 3; // cards
  const fakes = [];
  while (fakes.length < k - 1) {
    const f = { ...pick(rng, seen) };
    for (let c = level >= 6 ? 1 : 2; c > 0; c--) { const key = pick(rng, FACE_KEYS); f[key] = (f[key] + int(rng, 1, FACE[key].length - 1)) % FACE[key].length; }
    if (fresh([...seen, ...fakes], f)) fakes.push(f);
  }
  const answer = pick(rng, seen);
  return { seen, speed, kind: 'seen', answer, choices: shuffle(rng, [answer, ...fakes]) };
}

export default {
  id: 'faces', cat: 'memory', name: '창밖 얼굴', who: 'cat',
  thumb: face(look({ animal: 1, glasses: 1, hat: 0, tie: 0 }), 64),
  desc: '창밖으로 스쳐 간 얼굴을 기억해서 맞히기',
  line: '기차 창문으로 지나가는 얼굴을<br>잘 기억해 둬!', hint: '동물과 안경·모자·나비넥타이를 봐요',
  round(r) {
    const m = make(r.level, r.rng);
    const strip = h('div.strip', {}, m.seen.map((f) => h('div.facebox', { html: face(look(f), 76) })));
    const win = h('div.window', {}, strip);
    const q = h('div.q', {}, '지나가요!');
    r.stage.append(q, h('div.train', {}, win));
    const L = m.seen.length * 92;
    let x = win.clientWidth;
    r.frame((dt) => {
      x -= m.speed * dt;
      strip.style.transform = `translateX(${Math.round(x)}px)`;
      if (x > -L) return true;
      win.classList.add('empty');
      if (m.kind === 'seen') {
        q.textContent = '지나간 얼굴은?';
        for (const f of m.choices) r.pad.append(btn(face(look(f), 64), () => (f === m.answer ? r.right() : r.wrong())));
      } else {
        q.innerHTML = `<b>${ASK[m.feat]}</b> 동물은 몇 마리?`;
        for (const c of m.choices) r.pad.append(btn(`${c}마리`, () => (c === m.answer ? r.right() : r.wrong())));
      }
      return false;
    });
  },
};
