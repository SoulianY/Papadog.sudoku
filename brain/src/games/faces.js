// 기억 · 창밖 얼굴: a train passes with a passenger at every window; then pick, from the montage
// cards, the face that went by — or the one passenger who wore something (glasses, a hat, a beard).
import { h, btn } from '../ui.js';
import { face, FACE, FACE_KEYS, sameFace } from '../art.js';
import { int, pick, shuffle } from '../rand.js';

const randomFace = (rng) => Object.fromEntries(FACE_KEYS.map((k) => [k, int(rng, 0, FACE[k].length - 1)]));
// Stored as indexes; face() reads hat/glasses/beard values by index.
const look = (f) => ({ ...f, glasses: FACE.glasses[f.glasses], beard: FACE.beard[f.beard], hat: f.hat === 0 ? null : f.hat });
export const ASK = { glasses: '안경 쓴', hat: '모자 쓴', beard: '수염 난' };

// Under a hat with no beard only a sliver of hair shows, so hair colour does not tell faces apart.
const hidesHair = (f) => f.hat !== 0 && f.beard === 0;
const visible = (f) => (hidesHair(f) ? { ...f, hair: -1 } : f);
export const looksSame = (a, b) => sameFace(visible(a), visible(b));

// A copy of f with `times` features (never `keep`, nor hidden hair) moved to another value.
function nudge(rng, f, times, keep) {
  const g = { ...f };
  for (let c = times; c > 0; c--) {
    const k = pick(rng, FACE_KEYS.filter((x) => x !== keep && !(x === 'hair' && hidesHair(g))));
    g[k] = (g[k] + int(rng, 1, FACE[k].length - 1)) % FACE[k].length;
  }
  return g;
}

export function make(level, rng) {
  const n = Math.min(8, 3 + Math.floor(level / 2));
  const k = level >= 6 ? 4 : 3; // montage cards
  const speed = 170 + 40 * level; // px per second
  const changes = level >= 6 ? 1 : 2;
  const fresh = (list, f) => !list.some((s) => looksSame(s, f));
  if (level >= 3 && rng() < 0.6) {
    // Exactly one passenger has the asked feature. Cards: that passenger, look-alikes with the
    // feature who never passed, and maybe a passenger without it.
    const feat = pick(rng, Object.keys(ASK));
    const who = int(rng, 0, n - 1);
    const seen = [];
    while (seen.length < n) {
      const f = { ...randomFace(rng), [feat]: seen.length === who ? int(rng, 1, FACE[feat].length - 1) : 0 };
      if (fresh(seen, f)) seen.push(f);
    }
    const answer = seen[who];
    const choices = [answer];
    if (rng() < 0.5) choices.push(pick(rng, seen.filter((f) => f !== answer)));
    while (choices.length < k) { const f = nudge(rng, answer, changes, feat); if (fresh(choices, f)) choices.push(f); }
    return { seen, speed, kind: 'cond', feat, answer, choices: shuffle(rng, choices) };
  }
  const seen = [];
  while (seen.length < n) { const f = randomFace(rng); if (fresh(seen, f)) seen.push(f); }
  const answer = pick(rng, seen);
  const choices = [answer];
  while (choices.length < k) { const f = nudge(rng, pick(rng, seen), changes); if (fresh([...seen, ...choices], f)) choices.push(f); }
  return { seen, speed, kind: 'seen', answer, choices: shuffle(rng, choices) };
}

const O = '#2a1d48';
const inner = (svg) => svg.replace(/^<svg[^>]*>|<\/svg>$/g, '');
const at = (x, y, s, svg) => `<g transform="translate(${x} ${y}) scale(${s})">${inner(svg)}</g>`;
const wheel = (x, y) => `<g transform="translate(${x} ${y})"><g class="spin"><circle r="11" fill="#4a4e6e" stroke="${O}" stroke-width="3"/>`
  + `<path d="M-6 0h12M0-6v12" stroke="#c9cfdc" stroke-width="3" stroke-linecap="round"/></g></g>`;
const glare = (x, y, w, hgt) => `<path d="M${x + w * 0.55} ${y + 3}h${w * 0.22}l${-w * 0.42} ${hgt - 6}h${-w * 0.22}z" fill="#fff" opacity=".35"/>`;

// The whole train as one SVG (px units): an engine at the front (left), then cars of two windows.
function trainSvg(seen) {
  const H = 128, line = `stroke="${O}" stroke-width="3" stroke-linejoin="round"`;
  let s = '', x = 0;
  // engine
  s += wheel(30, 116) + wheel(80, 116);
  s += `<path d="M34 12H104V112H12Q4 112 4 104V74C4 38 16 12 34 12Z" fill="#eef1f7" ${line}/>`;
  s += `<path d="M5 94H103V102H5Z" fill="#f2b21b"/><path d="M34 12H104V112H12Q4 112 4 104V74C4 38 16 12 34 12Z" fill="none" ${line}/>`;
  s += `<path d="M16 56C18 38 28 26 44 26H76Q82 26 82 32V56Z" fill="#bfe6ff" ${line}/><circle cx="17" cy="82" r="6" fill="#ffe14d" ${line}/>`;
  x = 104;
  for (let i = 0; i < seen.length; i += 2) {
    const sit = seen.slice(i, i + 2), w = 12 + 80 * sit.length, x0 = x + 10;
    s += `<rect x="${x}" y="92" width="12" height="8" rx="2" fill="#4a4e6e" ${line}/>`;
    for (const dx of sit.length === 2 ? [22, 48, w - 48, w - 22] : [22, w - 22]) s += wheel(x0 + dx, 116);
    s += `<rect x="${x0 + 10}" y="4" width="${w - 20}" height="14" rx="6" fill="#c9cfdc" ${line}/>`;
    s += `<rect x="${x0}" y="12" width="${w}" height="100" rx="12" fill="#eef1f7"/><path d="M${x0 + 1} 94h${w - 2}v8h${-(w - 2)}z" fill="#f2b21b"/>`;
    s += `<rect x="${x0}" y="12" width="${w}" height="100" rx="12" fill="none" ${line}/>`;
    sit.forEach((f, j) => {
      const wx = x0 + 12 + 80 * j;
      s += `<rect x="${wx}" y="20" width="68" height="68" rx="12" fill="#bfe6ff"/>`;
      s += at(wx + 4, 24, 0.6, face(look(f))) + glare(wx, 20, 68, 68);
      s += `<rect x="${wx}" y="20" width="68" height="68" rx="12" fill="none" ${line}/>`;
    });
    x = x0 + w;
  }
  return { html: `<svg viewBox="0 0 ${x + 2} ${H}" width="${x + 2}" height="${H}">${s}</svg>`, width: x + 2 };
}

// The snapshot: a shadow passenger with a question mark, wearing the asked feature if any.
const FEAT = {
  glasses: `<circle cx="38" cy="56" r="10" fill="#bfe9ff" stroke="${O}" stroke-width="4"/><circle cx="62" cy="56" r="10" fill="#bfe9ff" stroke="${O}" stroke-width="4"/><path d="M48 56h4" stroke="${O}" stroke-width="4"/>`,
  hat: `<path d="M20 34c2-18 14-26 30-26s28 8 30 26z" fill="#f2b21b" stroke="${O}" stroke-width="4" stroke-linejoin="round"/><path d="M12 36c20-6 56-6 76 0v6c-20-6-56-6-76 0z" fill="#f2b21b" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>`,
  beard: `<path d="M22 64c4 22 16 26 28 26s24-4 28-26c-8 8-16 8-28 8s-20 0-28-8z" fill="#f2b21b" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>`,
};
function shadow(feat) {
  const line = `stroke="${O}" stroke-width="4"`;
  return `<svg viewBox="0 0 100 100"><circle cx="18" cy="56" r="8" fill="#5a5f86" ${line}/><circle cx="82" cy="56" r="8" fill="#5a5f86" ${line}/>`
    + `<ellipse cx="50" cy="54" rx="32" ry="34" fill="#5a5f86" ${line}/>${feat ? FEAT[feat] : ''}`
    + `<text x="50" y="${feat === 'glasses' ? 84 : 70}" text-anchor="middle" font-size="${feat === 'glasses' ? 24 : 34}" font-weight="700" fill="#fff">?</text></svg>`;
}

// Thumbnail: one train window with a passenger.
const THUMB = `<svg viewBox="0 0 100 100"><circle cx="26" cy="88" r="8" fill="#4a4e6e" stroke="${O}" stroke-width="4"/><circle cx="74" cy="88" r="8" fill="#4a4e6e" stroke="${O}" stroke-width="4"/>`
  + `<rect x="4" y="6" width="92" height="80" rx="16" fill="#eef1f7"/><path d="M6 74h88v6h-88z" fill="#f2b21b"/><rect x="4" y="6" width="92" height="80" rx="16" fill="none" stroke="${O}" stroke-width="4"/>`
  + `<rect x="14" y="14" width="72" height="56" rx="12" fill="#bfe6ff"/>${at(22, 13, 0.56, face(look({ skin: 0, hair: 1, glasses: 1, hat: 1, beard: 0 })))}`
  + `<rect x="14" y="14" width="72" height="56" rx="12" fill="none" stroke="${O}" stroke-width="4"/></svg>`;

export default {
  id: 'faces', cat: 'memory', name: '창밖 얼굴', who: 'cat',
  thumb: THUMB,
  desc: '기차 창문으로 스쳐 간 얼굴을 기억해서 고르기',
  line: '기차 창밖 승객 얼굴을<br>잘 기억해 둬!', hint: '안경·모자·수염·머리색을 봐요',
  round(r) {
    const m = make(r.level, r.rng);
    const t = trainSvg(m.seen);
    const train = h('div.faces-train', { html: t.html });
    const scene = h('div.faces-scene', { html: SCENE }, train);
    const photo = h('div.faces-photo', { html: shadow(m.kind === 'cond' ? m.feat : null) });
    const shot = h('div.faces-shot', {}, photo);
    const q = h('div.q', {}, '승객 얼굴을 잘 봐요!');
    r.stage.append(q, scene, shot);
    const cards = m.choices.map((f) => {
      const b = btn('', () => {
        if (!r.live) return;
        const ok = f === m.answer;
        b.classList.add(ok ? 'hit' : 'bad');
        if (!ok) cards[m.choices.indexOf(m.answer)].classList.add('ans');
        photo.innerHTML = face(look(m.answer));
        shot.classList.add(ok ? 'ok' : 'no');
        ok ? r.right() : r.wrong();
      }, 'mug');
      b.disabled = true;
      return b;
    });
    r.pad.append(...cards);
    const W = scene.clientWidth;
    let x = W;
    r.frame((dt) => {
      x -= m.speed * dt;
      train.style.transform = `translateX(${x.toFixed(1)}px)`;
      if (x > -t.width) return true;
      q.innerHTML = m.kind === 'cond' ? `<b>${ASK[m.feat]}</b> 승객은?` : '방금 지나간 얼굴은?';
      shot.classList.add('on');
      cards.forEach((b, i) => {
        b.innerHTML = face(look(m.choices[i]), 64);
        b.style.setProperty('--i', i);
        b.classList.add('flip');
        b.disabled = false;
      });
      return false;
    });
  },
};

// Backdrop: sky, clouds, hills and the track the train runs on (rail 18px above the bottom).
const SCENE = `<svg class="faces-bg" viewBox="0 0 360 170" preserveAspectRatio="xMidYMax slice">
<rect width="360" height="170" fill="#bfe6ff"/>
<path d="M40 40a12 12 0 0 1 22-6a10 10 0 0 1 16 8h-38z" fill="#fff"/><path d="M250 28a14 14 0 0 1 26-6a10 10 0 0 1 16 8h-42z" fill="#fff"/>
<path d="M0 120C40 84 80 86 120 108S200 70 250 96S330 84 360 100V170H0Z" fill="#a6dc8f"/>
<path d="M0 138H360V170H0Z" fill="#7fc86e"/><path d="M0 146H360V162H0Z" fill="#c9c2b4"/>
<path d="M0 150H360" stroke="#7a5a45" stroke-width="8" stroke-dasharray="6 12"/>
<path d="M0 152H360" stroke="#5b5f7a" stroke-width="3"/></svg>`;
