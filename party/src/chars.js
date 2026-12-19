// The cast — an original set of anime-style people, drawn as one set: big glossy eyes with gradient
// irises, cel shading (shade to the lower right, soft gloss upper left, warm rim on the far edge),
// outlines that thicken toward the shadow side, and a hair "angel ring" highlight. The gradients
// (#shd, #shs, #shh, #gls, #rim, #bl, #cs, #ir-*) live in the always-rendered defs <svg> in index.html,
// in objectBoundingBox units, so one overlay shades any shape.
//
//   하루 (hero, player)  orange track top, chestnut spiky hair + red headband, amber eyes — rope, dig, clock, bubble, camera
//   미나 (RED friend)    red dress, pink twin tails, rose eyes               — group photo CAM 1
//   준   (GREEN friend)  green hoodie, dark teal messy hair, green eyes      — group photo CAM 2
//   소라 (BLUE friend)   blue pinafore, silver-blue bob + star clip, blue eyes — group photo CAM 3
//   레오 (MC host)       purple suit, golden quiff, violet eyes              — rock-paper-scissors
const O = '#2a1236';
const svg = (vb, body, cls = '') => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;
const f1 = (n) => +n.toFixed(2);

export const E = (cx, cy, rx, ry = rx) => `M${f1(cx - rx)} ${f1(cy)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0z`;
const R = (x, y, w, h, r) => `M${f1(x + r)} ${f1(y)}h${f1(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${f1(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${f1(-(w - 2 * r))}a${r} ${r} 0 0 1 ${-r} ${-r}v${f1(-(h - 2 * r))}a${r} ${r} 0 0 1 ${r} ${-r}z`;

// One shaded part. The dark copy underneath, nudged down-right, makes the line heavier on the shadow side.
export function part(d, fill, { w = 3, shade = 'shd', gloss = true, rim = true, t = '' } = {}) {
  const tr = t ? ` transform="${t}"` : '';
  return `<g${tr}><path d="${d}" fill="${O}" stroke="${O}" stroke-width="${w + 2.2}" stroke-linejoin="round" transform="translate(.8 1.5)"/>`
    + `<path d="${d}" fill="${fill}" stroke="${O}" stroke-width="${w}" stroke-linejoin="round"/>`
    + (shade ? `<path d="${d}" fill="url(#${shade})"/>` : '')
    + (rim ? `<path d="${d}" fill="url(#rim)"/>` : '')
    + (gloss ? `<path d="${d}" fill="url(#gls)"/>` : '') + '</g>';
}
const shine = (d, w = 3, o = 0.85, c = '#fff') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
const shadowBlob = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#cs)"/>`;
const sparkleP = (x, y, r, c = '#fff') => `<path d="M${x} ${y - r}q${r * 0.18} ${r * 0.82} ${r} ${r}q${-r * 0.82} ${r * 0.18} ${-r} ${r}q${-r * 0.18} ${-r * 0.82} ${-r} ${-r}q${r * 0.82} ${-r * 0.18} ${r} ${-r}z" fill="${c}" stroke="${O}" stroke-width="1.2"/>`;

const SKIN = '#ffe3d1', SKIN_D = '#f2a98f', LIP = '#c2304e';

// ── Face pieces (head box 100×100: face centre 50,62, chin 89) ──
// Anime eye: white, gradient iris, pupil, two catch lights, heavy upper lash with an outer flick.
function eye(x, y, iris, side, dx = 0) {
  return `<path d="M${x - 8.4} ${y - 1}C${x - 7.6} ${y - 9.4} ${x + 7.6} ${y - 10} ${x + 8.4} ${y - 1.6}C${x + 8} ${y + 9.6} ${x - 8} ${y + 10} ${x - 8.4} ${y - 1}z" fill="#fff"/>`
    + `<ellipse cx="${x + dx}" cy="${y + 1.4}" rx="6.4" ry="8.4" fill="url(#ir-${iris})"/>`
    + `<ellipse cx="${x + dx}" cy="${y - 2.6}" rx="5.4" ry="3.2" fill="#14061e" opacity=".35"/>`
    + `<ellipse cx="${x + dx}" cy="${y + 2}" rx="3" ry="4.3" fill="#16061e"/>`
    + `<ellipse cx="${x + dx + 2.6}" cy="${y - 3.2}" rx="2.8" ry="3.3" fill="#fff"/><circle cx="${x + dx - 2.6}" cy="${y + 5}" r="1.4" fill="#fff" opacity=".9"/><path d="M${x + dx - 4} ${y + 7.2}q4 1.6 8 0" stroke="#fff" stroke-width="1" opacity=".5" fill="none"/>`
    + `<path d="M${x - 9.4} ${y - 0.4}Q${x - 1} ${y - 14} ${x + 9.4} ${y - 2.6}Q${x} ${y - 10.6} ${x - 9.4} ${y - 0.4}z" fill="${O}" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>`
    + `<path d="M${x + side * 8.6} ${y - 1.6 + (side < 0 ? 1.2 : 0)}l${side * 3} -2.6" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>`
    + `<path d="M${x - 4.6} ${y + 9.6}Q${x} ${y + 10.8} ${x + 4.6} ${y + 9.6}" fill="none" stroke="${O}" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>`;
}
const brow = (x, y, c, tilt = 0) => `<path d="M${x - 6} ${y + tilt}Q${x} ${y - 3} ${x + 6} ${y - tilt}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`;
// Closed eyes as tapered crescents: happy (^), sleepy (u), flat blink (–), squeezed (> <), wink (x).
const arcUp = (x, y, w = 7.2) => `<path d="M${x - w} ${y + 2}Q${x} ${f1(y - w * 1.2)} ${x + w} ${y + 2}Q${x} ${f1(y - w * 0.55)} ${x - w} ${y + 2}z" fill="${O}"/>`;
const arcDown = (x, y, w = 6.6) => `<path d="M${x - w} ${y - 1}Q${x} ${f1(y + w)} ${x + w} ${y - 1}Q${x} ${f1(y + w * 0.42)} ${x - w} ${y - 1}z" fill="${O}"/>`;
const dash = (x, y, w = 6.4) => `<path d="M${x - w} ${y}Q${x} ${y + 1.6} ${x + w} ${y}Q${x} ${y + 3.4} ${x - w} ${y}z" fill="${O}" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>`;
const xEye = (x, y, w = 4.6) => `<path d="M${x - w} ${y - w}l${w * 2} ${w * 2}M${x + w} ${y - w}l${-w * 2} ${w * 2}" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`;
const squint = (x, y, side) => `<path d="M${x - 6 * side} ${y - 4.4}l${12 * side} 4.4l${-12 * side} 4.4" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
const blush = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="3.8" fill="url(#bl)"/><path d="M${x - 2.6} ${y - 1}l-1.4 2.2M${x + 0.6} ${y - 1}l-1.4 2.2M${x + 3.8} ${y - 1}l-1.4 2.2" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".7"/>`;
const nose = `<path d="M50.6 72l-1.4 2.6h2.2" fill="none" stroke="${SKIN_D}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
const mouthOpen = (x, y, w = 6.4, h = 6) => `<path d="M${x - w} ${y}Q${x} ${y - 1.4} ${x + w} ${y}Q${x + w * 0.6} ${y + h * 1.2} ${x} ${y + h * 1.2}Q${x - w * 0.6} ${y + h * 1.2} ${x - w} ${y}z" fill="#8a1636" stroke="${O}" stroke-width="2" stroke-linejoin="round"/><path d="M${x - w * 0.5} ${y + h * 0.88}Q${x} ${y + h * 0.36} ${x + w * 0.5} ${y + h * 0.88}Q${x} ${y + h * 1.14} ${x - w * 0.5} ${y + h * 0.88}z" fill="#ff7a96"/><path d="M${x - w * 0.7} ${y + 0.6}h${w * 1.4}" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`;
const mouthSmile = (x, y, w = 4.4) => `<path d="M${x - w} ${y}Q${x} ${y + w * 0.9} ${x + w} ${y}" fill="none" stroke="${LIP}" stroke-width="2.2" stroke-linecap="round"/>`;
const mouthFlat = (x, y, w = 3.6) => `<path d="M${x - w} ${y}h${w * 2}" stroke="${LIP}" stroke-width="2.2" stroke-linecap="round"/>`;
const mouthO = (x, y, r = 3.4) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.25}" fill="#8a1636" stroke="${O}" stroke-width="2"/>`;
const mouthWave = (x, y) => `<path d="M${x - 6} ${y}q1.5-2.4 3 0t3 0 3 0 3 0" fill="none" stroke="${LIP}" stroke-width="2" stroke-linecap="round"/>`;
const tongue = (x, y) => `<path d="M${x - 5} ${y}h10" stroke="${LIP}" stroke-width="2.2" stroke-linecap="round"/><path d="M${x - 3.4} ${y}v4.6a3.4 3.4 0 0 0 6.8 0V${y}" fill="#ff7a96" stroke="${O}" stroke-width="1.8"/>`;

// Expressions. Photo poses must read at a glance: smile, turn, blink, yawn, tongue, doze, look.
function features(pose, P) {
  const iris = P.iris, hd = P.dark;
  const B = (t = 0) => brow(36.5, 49, hd, t) + brow(63.5, 49, hd, -t);
  switch (pose) {
    case 'smile': case 'happy': return { eyes: arcUp(36.5, 64, 8) + arcUp(63.5, 64, 8), brows: B(1), mouth: mouthOpen(50, 79, 5.6, 5.4), cheeks: true };
    case 'cheer': return { eyes: eye(36.5, 64, iris, -1) + eye(63.5, 64, iris, 1), brows: B(1), mouth: mouthOpen(50, 79, 5.6, 5.4), cheeks: true };
    case 'turn': return { eyes: eye(31, 64, iris, -1, -3) + eye(55, 64, iris, 1, -3), brows: brow(32, 48, hd) + brow(55, 48, hd), mouth: mouthFlat(44, 81, 2.8), cheeks: false, shift: -7 };
    case 'blink': return { eyes: dash(36.5, 65, 7.4) + dash(63.5, 65, 7.4), brows: B(), mouth: mouthFlat(50, 81), cheeks: false };
    case 'yawn': return { eyes: squint(36.5, 64, 1) + squint(63.5, 64, -1), brows: B(-1.4), mouth: mouthO(50, 81, 5.2), cheeks: false, tear: true };
    case 'tongue': return { eyes: arcUp(36.5, 64, 8) + xEye(63.5, 63), brows: B(1), mouth: tongue(50, 79), cheeks: true };
    case 'doze': return { eyes: arcDown(36.5, 64, 7.4) + arcDown(63.5, 64, 7.4), brows: B(-1), mouth: mouthO(50, 81, 2.2), cheeks: false, zzz: true };
    case 'look': return { eyes: eye(36.5, 64, iris, -1, 3) + eye(63.5, 64, iris, 1, 3), brows: B(), mouth: mouthFlat(53, 81), cheeks: false };
    case 'focus': return { eyes: eye(36.5, 65, iris, -1) + eye(63.5, 65, iris, 1) + `<path d="M27 58.5q9.5-4 19 0M54 58.5q9.5-4 19 0" fill="${SKIN}" stroke="${O}" stroke-width="2.6"/>`, brows: brow(36.5, 51, hd, 2.8) + brow(63.5, 51, hd, -2.8), mouth: mouthFlat(50, 81, 3), cheeks: false };
    case 'ouch': return { eyes: squint(36.5, 64, 1) + squint(63.5, 64, -1), brows: B(-2.4), mouth: mouthWave(50, 81), cheeks: false, tear: true };
    case 'tease': return { eyes: arcUp(36.5, 64, 8) + eye(63.5, 64, iris, 1), brows: B(1), mouth: tongue(50, 79), cheeks: true };
    default: return { eyes: eye(36.5, 64, iris, -1) + eye(63.5, 64, iris, 1), brows: B(), mouth: mouthSmile(50, 79, 3.8), cheeks: true };
  }
}

// A whole head: back hair, ears, face, features, bangs, accessories. Box 100×100.
const FACE = 'M50 89C38.5 89 24 80.5 21.6 63.5C19.4 47 30.5 31 50 31C69.5 31 80.6 47 78.4 63.5C76 80.5 61.5 89 50 89z';
function head(P, pose) {
  const F = features(pose, P);
  const sh = F.shift ?? 0;
  const ear = (x) => part(E(x, 64, 4.6, 6.6), SKIN, { w: 2.4, shade: 'shs', gloss: false, rim: false });
  const feats = `<g class="eyes">${F.eyes}</g>${F.brows}${nose}${F.mouth}${F.cheeks ? blush(29, 75) + blush(71, 75) : ''}`
    + (F.tear ? `<path d="M73 59q3 4 0 6-3-2 0-6z" fill="#9fdcff" stroke="${O}" stroke-width="1.2"/>` : '')
    + (F.zzz ? `<text x="72" y="30" class="zzz">Zzz</text><circle cx="58" cy="80" r="4.6" fill="#bfe6ff" stroke="${O}" stroke-width="1.4" opacity=".9"/>` : '');
  return `${P.back()}${sh ? ear(78.5) : ear(21.6) + ear(78.4)}
    ${part(FACE, SKIN, { shade: 'shs', gloss: false })}
    <path d="M30 84q20 10 40 0" fill="none" stroke="${SKIN_D}" stroke-width="3" opacity=".35"/>
    <g${sh ? ` transform="translate(${sh} 0)"` : ''}>${feats}</g>
    <g${sh ? ` transform="translate(${sh * 0.5} 0)"` : ''}>${P.front()}</g>`;
}
// Hair part: hair colour with its own darker shade, no airbrush gloss (the angel ring does that job).
const hair = (d, P, o = {}) => part(d, P.hair, { shade: 'shh', gloss: false, w: 2.6, ...o });
const ring = (d, P) => shine(d, 3.2, 0.75, P.light);

// Bangs: the crown outline, then fat pointed locks back across the forehead.
// pts alternate root/tip; each side drops from its root and curls into the tip, so locks read as hair, not teeth.
const locks = (crown, pts) => {
  let [px, py] = crown.match(/(-?[\d.]+) (-?[\d.]+)$/).slice(1).map(Number);
  return crown + pts.map(([x, y]) => {
    const tip = y > py, [rx, ry] = tip ? [px, py] : [x, y];
    const [tx, ty] = tip ? [x, y] : [px, py];
    const c = `${(rx + (tx - rx) * 0.12).toFixed(1)} ${(ry + (ty - ry) * 0.7).toFixed(1)}`;
    px = x; py = y; return `Q${c} ${x} ${y}`;
  }).join('') + 'z';
};
const strands = (P, d) => `<path d="${d}" fill="none" stroke="${P.dark}" stroke-width="1.5" stroke-linecap="round" opacity=".55"/>`;

const CAST = {
  hero: {
    name: '하루', hair: '#c9763a', dark: '#6a3214', light: '#ffd6a8', iris: 'a', outfit: ['#ff8a1f', '#fff1dc'],
    back() { return hair('M13 72C7 40 24 11 50 11C76 11 93 40 87 72L80 76C78 60 72 50 64 46H36C28 50 22 60 20 76z', this); },
    front() {
      return hair(locks('M14 64C11 44 18 28 28 20L23 5L38 13L44 0L54 10L67 2L68 15C81 22 90 42 86 64', [[80, 46], [76, 62], [66, 44], [58, 60], [50, 42], [41, 59], [33, 44], [24, 61], [18, 48], [14, 64]]), this)
        + strands(this, 'M40 16q-5 12-4 24M58 14q4 12 2 26M30 24q-6 10-6 20')
        + ring('M28 28q22-12 44 0', this)
        + part('M17 46q33-13 66 0v6q-33-13-66 0z', '#ff3346', { w: 2.2, rim: false }) + '<path d="M26 46q24-8 48 0" stroke="#fff" stroke-width="1.6" opacity=".7" fill="none"/>';
    },
  },
  mina: {
    name: '미나', hair: '#ff5c94', dark: '#a8204e', light: '#ffd6e8', iris: 'p', outfit: ['#ff3346', '#ffd6dc'],
    back() {
      return hair('M2 98C-5 70 5 44 18 38C13 60 15 82 25 100z', this) + hair('M98 98C105 70 95 44 82 38C87 60 85 82 75 100z', this)
        + hair('M13 78C7 42 24 11 50 11C76 11 93 42 87 78z', this)
        + part(E(16, 36, 6.4), '#ff3346', { w: 2.2, rim: false }) + part(E(84, 36, 6.4), '#ff3346', { w: 2.2, rim: false });
    },
    front() {
      return hair(locks('M15 66C11 38 28 14 50 14C72 14 89 38 85 66', [[80, 46], [75, 60], [66, 42], [58, 58], [50, 40], [42, 58], [34, 42], [25, 60], [19, 48], [15, 66]]), this)
        + hair('M17 52C14 66 17 80 24 88C25 74 25 62 27 52z', this) + hair('M83 52C86 66 83 80 76 88C75 74 75 62 73 52z', this)
        + strands(this, 'M42 18q-4 14-4 28M60 18q3 14 2 28')
        + ring('M26 30q24-12 48 0', this);
    },
  },
  jun: {
    name: '준', hair: '#2c5a6e', dark: '#10283a', light: '#a6ecf2', iris: 'g', outfit: ['#22b84a', '#d4ffd8'],
    back() { return hair('M13 70C7 40 24 12 50 12C76 12 93 40 87 70L80 74C78 60 72 50 64 46H36C28 50 22 60 20 74z', this); },
    front() {
      return hair(locks('M14 66C10 36 28 12 52 12C77 12 91 34 86 66', [[81, 44], [78, 60], [68, 40], [62, 56], [52, 36], [42, 57], [34, 42], [24, 60], [18, 48], [14, 66]]), this)
        + hair('M52 13C53 4 62 -1 70 2C63 4 60 8 60 14z', this)
        + strands(this, 'M60 16q-6 10-6 22M44 16q-8 10-10 26M74 22q2 10 0 20')
        + ring('M30 28q20-11 42-3', this);
    },
  },
  sora: {
    name: '소라', hair: '#a9c6ff', dark: '#4a62a8', light: '#ffffff', iris: 'b', outfit: ['#2f7bff', '#d6e8ff'],
    back() { return hair('M11 86C5 52 22 12 50 12C78 12 95 52 89 86Q80 93 73 84L73 60H27L27 84Q20 93 11 86z', this); },
    front() {
      return hair(locks('M15 68C11 38 30 13 52 13C74 13 89 36 85 68', [[80, 46], [76, 60], [68, 40], [60, 56], [51, 38], [42, 55], [35, 42], [26, 59], [19, 48], [15, 68]]), this)
        + hair('M16 56C14 68 16 80 24 89C25 76 26 64 28 54z', this) + hair('M84 56C86 68 84 80 76 89C75 76 74 64 72 54z', this)
        + strands(this, 'M50 16q-6 12-6 26M66 18q2 12 0 24')
        + ring('M28 30q24-12 46 0', this)
        + `<g transform="translate(74 40) rotate(14)">${part('M0-7.6l2.2 5.4 5.4.4-4.2 3.4 1.4 5.4L0 3.8-4.8 7-3.4 1.6-7.6-1.8l5.4-.4z', '#ffd21a', { w: 1.6, rim: false })}</g>`;
    },
  },
  leo: {
    name: '레오', hair: '#ffcf3a', dark: '#a86a00', light: '#fffbe0', iris: 'v', outfit: ['#7b3fe0', '#e6d6ff'],
    back() { return hair('M15 68C9 42 24 14 50 14C76 14 91 42 85 68L79 72C77 58 71 50 63 47H37C29 50 23 58 21 72z', this); },
    front() {
      return hair(locks('M15 62C12 42 21 26 33 20C30 10 40 -2 58 -1C73 0 83 8 86 18C78 15 71 16 68 20C81 27 89 42 85 62', [[80, 44], [74, 57], [64, 40], [55, 52], [46, 38], [36, 54], [28, 42], [20, 56], [15, 62]]), this)
        + strands(this, 'M44 6q12-4 24 4M40 14q10-6 26 0M30 26q-4 10-4 20')
        + ring('M38 10q16-9 32-2', this);
    },
  },
};
const ORDER = ['mina', 'jun', 'sora'];

// ── Hero (하루) ──────────────────────────────────────────
export function heroHead(face = 'happy') { return `<g class="hero-head">${head(CAST.hero, face)}</g>`; }
export const hero = (face = 'happy') => svg('0 0 100 100', heroHead(face), 'char');
// Old names kept for the views: the player character is now 하루.

// Shoulders under a head (title, clock), viewBox 0 0 100 140.
function bust(P, face, extra = '') {
  const [c, l] = P.outfit;
  return `${shadowBlob(50, 138, 34, 4)}
    ${part('M18 140c0-26 12-42 32-42s32 16 32 42z', c)}
    <path d="M40 99l10 12 10-12" fill="${l}" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
    ${part('M44 86h12v10q-6 5-12 0z', SKIN, { w: 2.2, shade: 'shs', gloss: false, rim: false })}
    ${extra}${head(P, face)}`;
}

// An open hand (bubble clap, rope grip, digging, card faces). Wrist at the bottom.
export const handArt = (skin = SKIN, cuff = CAST.hero.outfit[0]) => svg('0 0 64 64', `
  ${[[18, 6, 9, 26], [27.5, 2, 9, 28], [37, 4, 9, 27], [46, 11, 8.4, 22]].map(([x, y, w, h]) => part(R(x, y, w, h, w / 2), skin, { w: 2.6, shade: 'shs', gloss: false })).join('')}
  ${part(R(16, 22, 40, 32, 14), skin, { w: 2.8, shade: 'shs' })}
  ${part(R(4, 30, 9, 22, 4.5), skin, { w: 2.6, shade: 'shs', gloss: false, t: 'rotate(-38 9 44)' })}
  <path d="M24 34q6 6 0 12M33 33v10" fill="none" stroke="${SKIN_D}" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
  ${part(R(18, 50, 36, 13, 4), cuff, { w: 2.6, rim: false })}<path d="M22 54h28" stroke="#fff" stroke-width="2" opacity=".6"/>`, 'pawsvg');

// 하루 behind a pro camera with a flash unit on top (group photo). The .bulb lights on a shot.
export const heroCamera = () => svg('0 0 140 120', `
  <g transform="translate(25 -10) scale(.9)">${head(CAST.hero, 'focus')}</g>
  ${part(R(57, 38, 28, 18, 3), '#30333f', { w: 3 })}
  <rect x="61" y="42" width="20" height="10" rx="2" fill="#fff8d0" class="bulb"/>
  ${part(R(65, 54, 12, 10, 1), '#5a5f6e', { w: 2.4, gloss: false })}
  ${part(R(16, 60, 108, 54, 13), '#3a3e4c', { w: 3.4 })}
  <path d="M22 70h96" stroke="#5d6476" stroke-width="7" stroke-linecap="round" opacity=".7"/>
  <path d="M24 102h92" stroke="#1d1f28" stroke-width="5" stroke-linecap="round" opacity=".5"/>
  ${part(R(24, 54, 28, 13, 4), '#6a7082', { w: 2.6 })}
  ${part(E(104, 70, 5), '#ff3346', { w: 2.2, rim: false })}
  ${part(E(70, 90, 25), '#1c1f2a', { w: 3.4, gloss: false })}
  <circle cx="70" cy="90" r="18" fill="#0e1018" stroke="#7a8194" stroke-width="3"/>
  <circle cx="70" cy="90" r="12" fill="url(#lens)"/><circle cx="70" cy="90" r="5" fill="#070818"/>
  <ellipse cx="63" cy="83" rx="5" ry="3.4" fill="#fff" opacity=".9" transform="rotate(-35 63 83)"/><circle cx="77" cy="97" r="2" fill="#fff" opacity=".6"/>
  ${part(E(14, 96, 10, 9.5), SKIN, { w: 3, shade: 'shs' })}${part(E(126, 96, 10, 9.5), SKIN, { w: 3, shade: 'shs' })}`, 'cam');

// 하루 climbing (rope): orange tank top with a number, legs crossed round the rope. Hands are separate (.paw).
export const heroClimber = () => svg('0 0 100 150', `
  ${part('M34 126l-8 20h14l4-14zM66 126l8 20H60l-4-14z', '#2a3a6a', { w: 2.6 })}
  ${part(R(22, 140, 20, 8, 4), '#fff', { w: 2.4, rim: false })}${part(R(58, 140, 20, 8, 4), '#fff', { w: 2.4, rim: false })}
  ${part('M26 134c0-30 8-46 24-46s24 16 24 46q-24 6-48 0z', '#ff8a1f')}
  <path d="M36 92q14 12 28 0" fill="${SKIN}" stroke="${O}" stroke-width="2.4"/>
  ${part(E(50, 113, 10.5), '#fff', { w: 2.4, rim: false })}<text x="50" y="118" class="num" text-anchor="middle">1</text>
  ${part('M44 82h12v10q-6 5-12 0z', SKIN, { w: 2.2, shade: 'shs', gloss: false, rim: false })}
  ${head(CAST.hero, 'cheer')}`, 'climbsvg char');

// 하루 holding a little stopwatch (inner clock).
export const heroWatch = () => svg('0 0 100 150', `<g transform="translate(0 8)">${bust(CAST.hero, 'focus')}</g>
  ${part(E(74, 122, 13.5), '#fff', { w: 3 })}${part(R(70, 103, 8, 6, 2), '#ff3346', { w: 2, gloss: false, rim: false })}
  <path d="M74 122v-7M74 122l5 3" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>
  ${part(E(62, 130, 7.6, 7), SKIN, { w: 2.6, shade: 'shs' })}`, 'watchdog char');

// Title: 하루 with a microphone.
export const heroMic = () => svg('0 0 100 140', bust(CAST.hero, 'happy') + `<g transform="rotate(16 80 112)">${part(R(76, 104, 8, 30, 4), '#2b2e38', { w: 2.4 })}${part(E(80, 100, 9), '#c9ced6', { w: 2.6 })}<path d="M73 98h14M73 102h14" stroke="#7d828c" stroke-width="1.4"/></g>${part(E(77, 118, 7.6, 7), SKIN, { w: 2.6, shade: 'shs' })}`, 'char');

// ── Friends (photo subjects) ──────────────────────────────
export function friend(i, pose, body = false) {
  const P = CAST[ORDER[i]];
  return svg(body ? '0 -16 100 160' : '0 -6 100 104', `${body ? friendBody(i, pose) : ''}${head(P, pose)}${pose === 'smile' ? sparkleP(90, 18, 7, '#ffe14a') : ''}${body && pose === 'smile' ? vsign() : ''}`, `friend char pose-${pose}`);
}
// Stage outfits: 미나 = red dress, 준 = green hoodie, 소라 = blue pinafore.
function friendBody(i, pose) {
  const P = CAST[ORDER[i]], [c, l] = P.outfit;
  const hand = (x, y) => part(E(x, y, 6.6, 6.2), SKIN, { w: 2.4, shade: 'shs' });
  const arm = (d) => `<path d="${d}" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".35" transform="translate(-1.4 -1.4)"/>`;
  const armL = arm('M31 104q-9 12-7 26') + hand(24, 131);
  const armR = pose === 'smile' ? arm('M69 104q13-6 17-24') : arm('M69 104q9 12 7 26') + hand(76, 131);
  const deco = i === 0 ? `<path d="M34 128q16 8 32 0" fill="none" stroke="${l}" stroke-width="3"/><path d="M40 100l10 8 10-8" fill="#fff" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>${part(E(50, 110, 3.6), '#ffe14a', { w: 1.8, rim: false })}`
    : i === 1 ? `<path d="M36 100q14 10 28 0" fill="none" stroke="${l}" stroke-width="3"/><path d="M45 104v10M55 104v10" stroke="#fff" stroke-width="2" stroke-linecap="round"/>${part(R(38, 118, 24, 9, 4), l, { w: 2, rim: false })}`
      : `${part('M38 106h24v16H38z', l, { w: 2.2, rim: false })}<path d="M40 100l10 8 10-8" fill="#fff" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>${part(E(40, 106, 2.4), '#ffd21a', { w: 1.4, rim: false })}${part(E(60, 106, 2.4), '#ffd21a', { w: 1.4, rim: false })}`;
  return `${shadowBlob(50, 143, 30, 5)}
    ${part('M38 132h10v10a5 5 0 0 1-10 0zM52 132h10v10a5 5 0 0 1-10 0z', '#3a2a4a', { w: 2.4 })}
    ${part('M27 138c0-28 6-42 23-42s23 14 23 42q-23 6-46 0z', c)}
    ${part('M44 86h12v10q-6 5-12 0z', SKIN, { w: 2.2, shade: 'shs', gloss: false, rim: false })}
    ${deco}${armL}${armR}`;
}
// Raised hand making a V (drawn over the head so the hair never hides it).
const vsign = () => `<g transform="translate(87 76) rotate(12)">${part(R(-6.6, -20, 5.6, 16, 2.8), SKIN, { w: 2.2, shade: 'shs', gloss: false })}${part(R(0.6, -20, 5.6, 16, 2.8), SKIN, { w: 2.2, shade: 'shs', gloss: false, t: 'rotate(16 3.4 -4)' })}${part(E(0, 0, 7.6, 7), SKIN, { w: 2.4, shade: 'shs' })}</g>` + sparkleP(96, 44, 6, '#fff');

// ── 레오, the MC (rock-paper-scissors) ──────────────────────
export function host(mood = 'happy') {
  const P = CAST.leo, [c] = P.outfit;
  return svg('0 0 100 130', `
  ${shadowBlob(50, 128, 34, 4)}
  ${part('M18 130c0-26 12-38 32-38s32 12 32 38z', c)}
  <path d="M50 93l-11 37M50 93l11 37" stroke="#fff" stroke-width="6"/><path d="M50 93l-11 37M50 93l11 37" fill="none" stroke="${O}" stroke-width="2"/>
  ${part('M50 101l-11-6v12zM50 101l11-6v12z', '#ffcf3a', { w: 2.4, rim: false })}${part(E(50, 101, 3.2), '#f39a12', { w: 2, gloss: false, rim: false })}
  ${part('M44 72h12v22q-6 5-12 0z', SKIN, { w: 2.2, shade: 'shs', gloss: false, rim: false })}
  ${part(R(76, 88, 8, 26, 4), '#2b2e38', { w: 2.4, t: 'rotate(18 80 100)' })}
  ${part(E(75, 84, 8.6), '#c9ced6', { w: 2.6 })}<path d="M69 82h12M69 86h12" stroke="#7d828c" stroke-width="1.6"/>
  ${part(E(84, 110, 7, 6.6), SKIN, { w: 2.6, shade: 'shs' })}
  <g transform="translate(5 -4) scale(.9)">${head(P, mood)}</g>`, 'host-art char');
}

// The host's glove hands: 0 scissors, 1 rock, 2 paper.
export function hand(h, color = '#ffffff') {
  const fist = part(R(22, 44, 56, 44, 18), color, { w: 3.4 });
  const knuckles = `<path d="M36 52v10M50 51v11M64 52v10" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>`;
  const thumb = part('M24 66q-12-4-10 8 2 10 16 8z', color, { w: 3.2, gloss: false });
  const finger = (x, y, h2, rot = 0) => part(R(x, y, 15, h2, 7.5), color, { w: 3.2, t: `rotate(${rot} ${x + 7} ${y + h2})` });
  const cuff = part(R(26, 84, 48, 14, 5), '#8f6bff', { w: 3 });
  const body = h === 1 ? fist + knuckles + thumb
    : h === 0 ? finger(31, 8, 42, -12) + finger(52, 8, 42, 12) + fist + `<path d="M58 54v9M68 55v8" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>` + thumb
      : finger(25, 16, 36, -14) + finger(38, 6, 44, -4) + finger(51, 6, 44, 4) + finger(63, 14, 38, 14) + part(R(22, 40, 56, 48, 18), color, { w: 3.4 }) + part('M24 62q-16-8-14 6 2 8 18 6z', color, { w: 3.2, gloss: false });
  return svg('0 0 100 100', body + cuff + shine('M30 50q6-4 14-4', 3, 0.7), 'hand');
}
