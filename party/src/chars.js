// The cast — an original set of anime-style people, drawn as one set of rules:
//  · 2.5–3 heads tall, full bodies with shoulders, arms and hands joined up (a small two-bone rig: each
//    arm is posed by where its hand goes, the elbow is solved, the hand turns with the forearm).
//  · Two-step cel shading: a hard shadow crescent toward the lower right (each shape is clipped to itself
//    and a copy nudged toward the light is laid over it) plus a few hard highlights; hair casts a shadow
//    on the forehead. Outlines run heavier on the shadow side (a dark copy under every shape, nudged down-right).
//  · Every hand — on a body, on a card, the MC's gloves — comes from the same hand() so they read as one set.
//
//   하루 (hero, player)  orange tee, chestnut spiky hair + red headband, amber eyes, round face — rope, dig, clock, bubble, camera
//   미나 (RED friend)    red dress, pink twin tails, round face, big round eyes, petite        — group photo CAM 1
//   준   (GREEN friend)  green hoodie, dark teal messy hair, longer face, sharp eyes, lanky   — group photo CAM 2
//   소라 (BLUE friend)   white blouse + blue pinafore, silver-blue bob, soft face, droopy eyes, small — group photo CAM 3
//   레오 (MC host)       purple suit, white gloves, golden quiff, sharp chin, broad          — rock-paper-scissors
const O = '#2a1236';
const svg = (vb, body, cls = '') => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;
const f1 = (n) => +n.toFixed(2);
const D = Math.PI / 180;

export const E = (cx, cy, rx, ry = rx) => `M${f1(cx - rx)} ${f1(cy)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0z`;
const R = (x, y, w, h, r) => `M${f1(x + r)} ${f1(y)}h${f1(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${f1(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${f1(-(w - 2 * r))}a${r} ${r} 0 0 1 ${-r} ${-r}v${f1(-(h - 2 * r))}a${r} ${r} 0 0 1 ${r} ${-r}z`;

// Colour helpers: shadows lean violet, lights lean white.
const rgb = (c) => c.match(/\w\w/g).map((h) => parseInt(h, 16));
const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const dk = (c, t = 0.34) => mix(c, '#3a1466', t);
const lt = (c, t = 0.55) => mix(c, '#ffffff', t);

// Soft-shaded part (props, used by art.js too). The dark copy underneath, nudged down-right, makes the
// line heavier on the shadow side.
export function part(d, fill, { w = 3, shade = 'shd', gloss = true, rim = true, t = '' } = {}) {
  const tr = t ? ` transform="${t}"` : '';
  return `<g${tr}><path d="${d}" fill="${O}" stroke="${O}" stroke-width="${w + 2.2}" stroke-linejoin="round" transform="translate(.8 1.5)"/>`
    + `<path d="${d}" fill="${fill}" stroke="${O}" stroke-width="${w}" stroke-linejoin="round"/>`
    + (shade ? `<path d="${d}" fill="url(#${shade})"/>` : '')
    + (rim ? `<path d="${d}" fill="url(#rim)"/>` : '')
    + (gloss ? `<path d="${d}" fill="url(#gls)"/>` : '') + '</g>';
}

// Cel-shaded part: shadow colour, then the base colour shifted toward the light, clipped to the shape,
// leaves a hard shadow crescent on the lower right. hl: extra marks drawn inside the clip (highlights).
let uid = 0;
const nid = () => `k${(++uid).toString(36)}`;
function cel(d, base, { w = 2.4, sh = dk(base), s = 3, hl = '', t = '' } = {}) {
  const id = nid();
  return `<g${t ? ` transform="${t}"` : ''}><path d="${d}" fill="${O}" stroke="${O}" stroke-width="${f1(w + 1.8)}" stroke-linejoin="round" transform="translate(.7 1.3)"/>`
    + `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${sh}"/>`
    + `<g clip-path="url(#${id})"><path d="${d}" fill="${base}" transform="translate(${-s} ${f1(-s * 0.8)})"/>${hl}</g>`
    + `<path d="${d}" fill="none" stroke="${O}" stroke-width="${w}" stroke-linejoin="round"/></g>`;
}
// Round limb along a polyline: outline, colour, a hard shadow stripe to the lower right, a thin light.
function limb(pts, r, c, w = 2.3) {
  const d = 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L');
  const st = (sw, col, x = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f1(sw)}" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
  return st(2 * r + w + 1.5, O, ' transform="translate(.6 1.1)"') + st(2 * r + w, O) + st(2 * r, c)
    + st(r * 0.85, dk(c), ` transform="translate(${f1(r * 0.52)} ${f1(r * 0.42)})"`)
    + st(r * 0.3, lt(c, 0.6), ` transform="translate(${f1(-r * 0.45)} ${f1(-r * 0.45)})" opacity=".75"`);
}
const shine = (d, w = 3, o = 0.85, c = '#fff') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
const shadowBlob = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#cs)"/>`;
const sparkleP = (x, y, r, c = '#fff') => `<path d="M${x} ${y - r}q${r * 0.18} ${r * 0.82} ${r} ${r}q${-r * 0.82} ${r * 0.18} ${-r} ${r}q${-r * 0.18} ${-r * 0.82} ${-r} ${-r}q${r * 0.82} ${-r * 0.18} ${r} ${-r}z" fill="${c}" stroke="${O}" stroke-width="1.2"/>`;

const SKIN = '#ffe3d1', SKIN_SH = '#f6b4a6', SKIN_D = '#e8907e', LIP = '#c2304e';

// ── Hands ─────────────────────────────────────────────────
// One hand set for everyone. Local space: wrist at 0,0, the hand points down +y, thumb toward −x.
// Strokes merge into one silhouette (all outlines first, then all fills); 'front' strokes (a thumb across
// a fist) get their own outline on top.
const HANDS = {
  open: { base: [['M0 3L0 7.2', 10.4], ['M-3.5 8.6L-4.1 14.4', 3], ['M-1.15 9.2L-1.3 16', 3], ['M1.2 9.2L1.45 15.7', 3], ['M3.5 8.6L4.2 14', 2.8], ['M-4.4 4L-8.6 8.8', 3.3]], lines: 'M-2.35 11.6l-.2 2.6M.05 12v3M2.35 11.6l.3 2.6' },
  fist: { base: [['M0 3.2L0 8', 11.4]], front: [['M-4.6 5.2L.8 8.4', 3.6]], lines: 'M-3.2 10.6v-1.6M0 11.2v-1.8M3.2 10.6v-1.6' },
  v: { base: [['M0 3.2L0 7.6', 11], ['M-1.7 8L-3.4 17.6', 3.1], ['M1.7 8L3.6 17.4', 3.1]], front: [['M-4.6 5L.2 8.2', 3.5]], lines: 'M2.8 9.6v1.4' },
  point: { base: [['M0 3.2L0 7.6', 11], ['M-2.1 8L-2.5 17.8', 3.1]], front: [['M-4.6 5L-.6 8.4', 3.5]], lines: 'M1 10.4v-1.4M3.4 10v-1.4' },
};
function handG(kind, color = SKIN, k = 1, w = 2.2, rot = 0, mir = 1) {
  const H = HANDS[kind] ?? HANDS.open, ow = w / k;
  const sh = color === SKIN ? SKIN_SH : dk(color, 0.22);
  // Light comes from the upper left of the screen whatever way the hand is turned: turn the offsets back.
  const c = Math.cos(rot * D), sn = Math.sin(rot * D);
  const loc = (x, y) => [f1(mir * (x * c + y * sn)), f1(-x * sn + y * c)];
  const st = (list, sw, col, x = '') => list.map(([d, r]) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f1(r + sw)}" stroke-linecap="round"${x}/>`).join('');
  const [ux, uy] = loc(0.5 / k, 0.9 / k);
  const layer = (list) => st(list, ow + 1.2 / k, O, ` transform="translate(${ux} ${uy})"`) + st(list, ow, O) + st(list, 0, color)
    + list.map(([d, r]) => { const [sx, sy] = loc(r * 0.3, r * 0.26); return `<path d="${d}" fill="none" stroke="${sh}" stroke-width="${f1(r * 0.42)}" stroke-linecap="round" transform="translate(${sx} ${sy})"/>`; }).join('');
  return `<g transform="scale(${k})">${layer(H.base)}${H.front ? layer(H.front) : ''}<path d="${H.lines}" fill="none" stroke="${O}" stroke-width="${f1(0.9 / Math.sqrt(k))}" stroke-linecap="round" opacity=".7"/></g>`;
}
// Place a hand at wrist W, turned along the forearm (from elbow Ev), mirrored so the thumb faces the body.
function placeHand(kind, W, Ev, side, color, k = 0.95) {
  const ux = W[0] - Ev[0], uy = W[1] - Ev[1];
  const phi = Math.atan2(-ux, uy) / D;
  return `<g transform="translate(${f1(W[0])} ${f1(W[1])}) rotate(${f1(phi)}) scale(${side} 1)">${handG(kind, color, k, 2.2, phi, side)}</g>`;
}

// ── Face pieces (head box 100×100: face centre 50,62, chin 89) ──
// Anime eye: white, gradient iris, pupil, two catch lights, heavy upper lash with an outer flick.
// Styles: bright (default), round (bigger, extra lashes), sharp (flatter, upswept), droopy (outer corner down).
function eyeBase(x, y, iris, side, dx = 0) {
  return `<path d="M${x - 8.4} ${y - 1}C${x - 7.6} ${y - 9.4} ${x + 7.6} ${y - 10} ${x + 8.4} ${y - 1.6}C${x + 8} ${y + 9.6} ${x - 8} ${y + 10} ${x - 8.4} ${y - 1}z" fill="#fff"/>`
    + `<ellipse cx="${x + dx}" cy="${y + 1.4}" rx="6.4" ry="8.4" fill="url(#ir-${iris})"/>`
    + `<ellipse cx="${x + dx}" cy="${y - 2.6}" rx="5.4" ry="3.2" fill="#14061e" opacity=".35"/>`
    + `<ellipse cx="${x + dx}" cy="${y + 2}" rx="3" ry="4.3" fill="#16061e"/>`
    + `<ellipse cx="${x + dx + 2.6}" cy="${y - 3.2}" rx="2.8" ry="3.3" fill="#fff"/><circle cx="${x + dx - 2.6}" cy="${y + 5}" r="1.4" fill="#fff" opacity=".9"/><path d="M${x + dx - 4} ${y + 7.2}q4 1.6 8 0" stroke="#fff" stroke-width="1" opacity=".5" fill="none"/>`
    + `<path d="M${x - 9.4} ${y - 0.4}Q${x - 1} ${y - 14} ${x + 9.4} ${y - 2.6}Q${x} ${y - 10.6} ${x - 9.4} ${y - 0.4}z" fill="${O}" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>`
    + `<path d="M${x + side * 8.6} ${y - 1.6 + (side < 0 ? 1.2 : 0)}l${side * 3} -2.6" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>`
    + `<path d="M${x - 4.6} ${y + 9.6}Q${x} ${y + 10.8} ${x + 4.6} ${y + 9.6}" fill="none" stroke="${O}" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>`;
}
function eye(x, y, P, side, dx = 0) {
  const e = eyeBase(x, y, P.iris, side, dx);
  const at = (t) => `<g transform="translate(${x} ${y}) ${t} translate(${-x} ${-y})">${e}</g>`;
  switch (P.eyes) {
    case 'round': return at('scale(1.1 1.12)') + `<path d="M${x + side * 9.6} ${y - 5}l${side * 2.6} -3.4M${x + side * 7} ${y - 8.6}l${side * 1.6} -3.4" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/>`;
    case 'sharp': return at(`rotate(${side * -7}) scale(1.04 .8)`) + `<path d="M${x - 9} ${y - 5.4}Q${x} ${y - 9.4} ${x + 9} ${y - 6.4}" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round" transform="rotate(${side * -7} ${x} ${y})"/>`;
    case 'droopy': return at(`rotate(${side * 9}) scale(1.02 .94)`) + `<path d="M${x - 8.6} ${y - 4}Q${x} ${y - 7.6} ${x + 8.6} ${y - 4.6}" fill="none" stroke="${O}" stroke-width="1.6" stroke-linecap="round" opacity=".6" transform="rotate(${side * 9} ${x} ${y})"/>`;
    default: return e;
  }
}
function brow(x, y, P, tilt = 0, side = 1) {
  const c = P.dark;
  if (P.eyes === 'sharp') return `<path d="M${x - 7} ${y + 1 + tilt}L${x + 6.5} ${y - 1.6 - tilt}" stroke="${c}" stroke-width="3.2" stroke-linecap="round" transform="rotate(${side * -4} ${x} ${y})"/>`;
  if (P.eyes === 'droopy') return `<path d="M${x - 6} ${y + tilt}Q${x} ${y - 4} ${x + 6} ${y - tilt}" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" transform="translate(0 -2) rotate(${side * 8} ${x} ${y})"/>`;
  return `<path d="M${x - 6} ${y + tilt}Q${x} ${y - 3} ${x + 6} ${y - tilt}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`;
}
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
const teeth = (x, y) => `<path d="M${x - 6} ${y - 2.6}h12v5h-12z" fill="#fff" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/><path d="M${x - 6} ${y}h12M${x - 2} ${y - 2.6}v5M${x + 2} ${y - 2.6}v5" stroke="${O}" stroke-width="1" opacity=".6"/>`;
const tongue = (x, y) => `<path d="M${x - 5} ${y}h10" stroke="${LIP}" stroke-width="2.2" stroke-linecap="round"/><path d="M${x - 3.4} ${y}v4.6a3.4 3.4 0 0 0 6.8 0V${y}" fill="#ff7a96" stroke="${O}" stroke-width="1.8"/>`;

// Expressions. Photo poses must read at a glance: smile, turn, blink, yawn, tongue, doze, look.
function features(pose, P) {
  const B = (t = 0) => brow(36.5, 49, P, t, -1) + brow(63.5, 49, P, -t, 1);
  const open = (dx = 0) => eye(36.5, 64, P, -1, dx) + eye(63.5, 64, P, 1, dx);
  switch (pose) {
    case 'smile': case 'happy': return { eyes: arcUp(36.5, 64, 8) + arcUp(63.5, 64, 8), brows: B(1), mouth: mouthOpen(50, 79, 5.6, 5.4), cheeks: true };
    case 'cheer': return { eyes: open(), brows: B(1), mouth: mouthOpen(50, 79, 5.6, 5.4), cheeks: true };
    case 'turn': return { eyes: eye(31, 64, P, -1, -3) + eye(55, 64, P, 1, -3), brows: brow(32, 48, P, 0, -1) + brow(55, 48, P, 0, 1), mouth: mouthFlat(44, 81, 2.8), cheeks: false, shift: -7 };
    case 'blink': return { eyes: dash(36.5, 65, 7.4) + dash(63.5, 65, 7.4), brows: B(), mouth: mouthFlat(50, 81), cheeks: false };
    case 'yawn': return { eyes: squint(36.5, 64, 1) + squint(63.5, 64, -1), brows: B(-1.4), mouth: mouthO(50, 81, 5.2), cheeks: false, tear: true };
    case 'tongue': return { eyes: arcUp(36.5, 64, 8) + xEye(63.5, 63), brows: B(1), mouth: tongue(50, 79), cheeks: true };
    case 'doze': return { eyes: arcDown(36.5, 64, 7.4) + arcDown(63.5, 64, 7.4), brows: B(-1), mouth: mouthO(50, 81, 2.2), cheeks: false, zzz: true };
    case 'look': return { eyes: open(3), brows: B(), mouth: mouthFlat(53, 81), cheeks: false };
    case 'focus': return { eyes: open() + `<path d="M27 58.5q9.5-4 19 0M54 58.5q9.5-4 19 0" fill="${SKIN}" stroke="${O}" stroke-width="2.6"/>`, brows: brow(36.5, 51, P, 2.8, -1) + brow(63.5, 51, P, -2.8, 1), mouth: mouthFlat(50, 81, 3), cheeks: false };
    case 'effort': return { eyes: squint(36.5, 64, 1) + squint(63.5, 64, -1), brows: B(2.6), mouth: teeth(50, 81), cheeks: true, sweat: true };
    case 'shock': return { eyes: open() + `<circle cx="36.5" cy="66" r="3" fill="#fff"/><circle cx="63.5" cy="66" r="3" fill="#fff"/>`, brows: B(-2.6), mouth: mouthO(50, 81, 4), cheeks: false, sweat: true };
    case 'ouch': return { eyes: squint(36.5, 64, 1) + squint(63.5, 64, -1), brows: B(-2.4), mouth: mouthWave(50, 81), cheeks: false, tear: true };
    case 'tease': return { eyes: arcUp(36.5, 64, 8) + eye(63.5, 64, P, 1), brows: B(1), mouth: tongue(50, 79), cheeks: true };
    default: return { eyes: open(), brows: B(), mouth: mouthSmile(50, 79, 3.8), cheeks: true };
  }
}

// Face outlines: round (하루, 미나), long with a pointed chin (준), soft and wide (소라), sharp (레오).
const FACES = {
  round: 'M50 89C38.5 89 24 80.5 21.6 63.5C19.4 47 30.5 31 50 31C69.5 31 80.6 47 78.4 63.5C76 80.5 61.5 89 50 89z',
  long: 'M50 91.5C42 91 25 80 22.4 63C20.6 46 31 30 50 30C69 30 79.4 46 77.6 63C75 80 58 91 50 91.5z',
  soft: 'M50 88C35.5 88 21.6 80 20.8 63C20.2 46 31 31 50 31C69 31 79.8 46 79.2 63C78.4 80 64.5 88 50 88z',
  sharp: 'M50 91C44 90.5 26 79 22.6 63C20.8 46 31 30 50 30C69 30 79.2 46 77.4 63C74 79 56 90.5 50 91z',
};

// A whole head: back hair, ears, face (cel), hair shadow on the forehead, features, bangs, accessories.
function head(P, pose) {
  const F = features(pose, P);
  const sh = F.shift ?? 0, face = FACES[P.face] ?? FACES.round, fid = nid();
  const ear = (x) => cel(E(x, 64, 4.6, 6.6), SKIN, { w: 2.2, sh: SKIN_SH, s: 1.6 });
  const feats = `<g class="eyes">${F.eyes}</g>${F.brows}${nose}${F.mouth}${F.cheeks ? blush(29, 75) + blush(71, 75) : ''}`
    + (F.tear ? `<path d="M73 59q3 4 0 6-3-2 0-6z" fill="#9fdcff" stroke="${O}" stroke-width="1.2"/>` : '')
    + (F.sweat ? `<path d="M80 44q4 6 0 9-4-3 0-9z" fill="#bfe8ff" stroke="${O}" stroke-width="1.4"/>` : '')
    + (F.zzz ? `<text x="72" y="30" class="zzz">Zzz</text><circle cx="58" cy="80" r="4.6" fill="#bfe6ff" stroke="${O}" stroke-width="1.4" opacity=".9"/>` : '');
  return `${P.back()}${sh ? ear(78.5) : ear(21.6) + ear(78.4)}
    <clipPath id="${fid}"><path d="${face}"/></clipPath>
    ${cel(face, SKIN, { sh: SKIN_SH, s: 3.4, w: 2.8 })}
    <g clip-path="url(#${fid})"><path d="${P.bangs}" fill="${SKIN_SH}" transform="translate(${2 + sh * 0.5} 4.6)"/><path d="M26 86q24 9 48 0v8H26z" fill="${SKIN_SH}" opacity=".6"/></g>
    <g${sh ? ` transform="translate(${sh} 0)"` : ''}>${feats}</g>
    <g${sh ? ` transform="translate(${sh * 0.5} 0)"` : ''}>${P.front()}</g>`;
}
// Hair: cel shaded in its own darker tone; the "angel ring" is the hard highlight.
const hair = (d, P) => cel(d, P.hair, { sh: P.shade, s: 3.6, w: 2.6 });
const ring = (d, P) => shine(d, 3.2, 0.85, P.light);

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
const strands = (P, d) => `<path d="${d}" fill="none" stroke="${P.dark}" stroke-width="1.5" stroke-linecap="round" opacity=".6"/>`;
const star = (x, y, r, rot = 0, c = '#ffd21a') => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${r / 7.6})">${cel('M0-7.6l2.2 5.4 5.4.4-4.2 3.4 1.4 5.4L0 3.8-4.8 7-3.4 1.6-7.6-1.8l5.4-.4z', c, { w: 1.8, s: 1.6 })}</g>`;

const HERO_BANGS = locks('M12 66C8 46 13 34 20 27L9 22L24 17L19 4L35 11L42 -3L52 9L64 -1L67 12L82 6L80 21L93 24L83 33C89 42 90 54 88 66', [[82, 50], [78, 62], [70, 44], [62, 60], [53, 42], [44, 58], [35, 43], [26, 60], [19, 48], [12, 66]]);
const MINA_BANGS = locks('M15 66C11 38 28 14 50 14C72 14 89 38 85 66', [[80, 46], [75, 60], [66, 42], [58, 58], [50, 40], [42, 58], [34, 42], [25, 60], [19, 48], [15, 66]]);
const JUN_BANGS = locks('M14 66C10 36 28 12 52 12C77 12 91 34 86 66', [[81, 44], [78, 62], [68, 40], [62, 60], [52, 36], [40, 62], [34, 42], [24, 60], [18, 48], [14, 66]]);
const SORA_BANGS = locks('M15 68C11 38 30 13 52 13C74 13 89 36 85 68', [[80, 46], [76, 58], [68, 42], [60, 55], [51, 40], [42, 54], [35, 42], [26, 57], [19, 48], [15, 68]]);
const LEO_BANGS = locks('M15 62C12 42 21 26 33 20C30 10 40 -2 58 -1C73 0 83 8 86 18C78 15 71 16 68 20C81 27 89 42 85 62', [[80, 44], [74, 57], [64, 40], [55, 52], [46, 38], [36, 54], [28, 42], [20, 56], [15, 62]]);

const CAST = {
  hero: {
    name: '하루', hair: '#c9763a', dark: '#6a3214', light: '#ffe0b8', iris: 'a', face: 'round', eyes: 'bright',
    outfit: ['#ff8a1f', '#fff1dc'], bangs: HERO_BANGS,
    back() { return hair('M12 74C4 44 20 10 50 10C80 10 96 44 88 74L80 78C78 62 72 52 64 48H36C28 52 22 62 20 78z', this); },
    front() {
      return hair(this.bangs, this)
        + strands(this, 'M40 18q-5 12-4 22M60 14q4 12 2 24M28 28q-6 10-6 18M74 26q4 8 4 16')
        + ring('M30 30q20-11 40-2', this)
        + cel('M14 50q36-15 72 0l-1 6.4q-35-14-70 0z', '#ff3346', { w: 2.2, s: 1.6 }) + '<path d="M24 49q26-9 52 0" stroke="#fff" stroke-width="1.6" opacity=".75" fill="none"/>'
        + cel('M84 50l10 -3 2 7-10 1z', '#ff3346', { w: 2, s: 1.4 });
    },
  },
  mina: {
    name: '미나', hair: '#ff5c94', dark: '#a8204e', light: '#ffe2ee', iris: 'p', face: 'round', eyes: 'round',
    outfit: ['#ff3346', '#ffd6dc'], bangs: MINA_BANGS,
    back() {
      return hair('M2 102C-6 74 4 44 18 36C14 60 16 84 26 104z', this) + hair('M98 102C106 74 96 44 82 36C86 60 84 84 74 104z', this)
        + hair('M13 78C7 42 24 11 50 11C76 11 93 42 87 78z', this)
        + cel(E(17, 35, 6.6), '#ff3346', { w: 2.2, s: 2 }) + cel(E(83, 35, 6.6), '#ff3346', { w: 2.2, s: 2 })
        + '<circle cx="15" cy="33" r="1.8" fill="#fff" opacity=".85"/><circle cx="81" cy="33" r="1.8" fill="#fff" opacity=".85"/>';
    },
    front() {
      return hair(this.bangs, this)
        + hair('M17 52C14 66 17 80 24 88C25 74 25 62 27 52z', this) + hair('M83 52C86 66 83 80 76 88C75 74 75 62 73 52z', this)
        + strands(this, 'M42 18q-4 14-4 26M60 18q3 14 2 26')
        + ring('M26 30q24-12 48 0', this);
    },
  },
  jun: {
    name: '준', hair: '#2c5a6e', dark: '#0e2232', light: '#a6ecf2', iris: 'g', face: 'long', eyes: 'sharp',
    outfit: ['#22b84a', '#d4ffd8'], bangs: JUN_BANGS,
    back() { return hair('M12 72C4 40 22 10 50 10C78 10 96 40 88 72L82 78C80 62 72 50 64 46H36C28 50 20 62 18 78z', this); },
    front() {
      return hair(this.bangs, this)
        + hair('M52 13C53 4 62 -2 71 1C64 4 61 8 60 14z', this) + hair('M15 54C11 64 13 74 19 80C20 70 21 62 23 56z', this) + hair('M85 54C89 64 87 74 81 80C80 70 79 62 77 56z', this)
        + strands(this, 'M60 16q-6 10-6 22M44 16q-8 10-10 26M74 22q2 10 0 20')
        + ring('M30 28q20-11 42-3', this);
    },
  },
  sora: {
    name: '소라', hair: '#a9c6ff', dark: '#4a62a8', light: '#ffffff', iris: 'b', face: 'soft', eyes: 'droopy',
    outfit: ['#2f7bff', '#d6e8ff'], bangs: SORA_BANGS,
    back() { return hair('M10 90C3 54 20 11 50 11C80 11 97 54 90 90Q81 97 73 87L73 60H27L27 87Q19 97 10 90z', this); },
    front() {
      return hair(this.bangs, this)
        + hair('M16 56C14 70 15 82 23 92C25 78 26 66 28 54z', this) + hair('M84 56C86 70 85 82 77 92C75 78 74 66 72 54z', this)
        + strands(this, 'M50 16q-6 12-6 24M66 18q2 12 0 22')
        + ring('M28 30q24-12 46 0', this)
        + star(76, 40, 8, 14);
    },
  },
  leo: {
    name: '레오', hair: '#ffcf3a', dark: '#9a5e00', light: '#fffbe0', iris: 'v', face: 'sharp', eyes: 'sharp',
    outfit: ['#7b3fe0', '#e6d6ff'], bangs: LEO_BANGS,
    back() { return hair('M15 68C9 42 24 14 50 14C76 14 91 42 85 68L79 72C77 58 71 50 63 47H37C29 50 23 58 21 72z', this); },
    front() {
      return hair(this.bangs, this)
        + strands(this, 'M44 6q12-4 24 4M40 14q10-6 26 0M30 26q-4 10-4 20')
        + ring('M38 10q16-9 32-2', this);
    },
  },
};
for (const P of Object.values(CAST)) P.shade = dk(P.hair, 0.3);
const ORDER = ['mina', 'jun', 'sora'];
export const friendName = (i) => CAST[ORDER[i]].name;

// ── Bodies ────────────────────────────────────────────────
// Figure space 120×200, ground at y 194. Head 80 wide (scale .8), chin at 76; neck to the shoulders at y 92.
// Body types: shoulder half-width, arm radius and lengths, leg length (taller = longer legs).
const BODY = {
  hero: { sw: 14, ar: 4.3, l1: 18, l2: 16, leg: 50 },
  mina: { sw: 12.5, ar: 3.9, l1: 17, l2: 15, leg: 46 },
  jun: { sw: 14.5, ar: 4, l1: 20, l2: 18, leg: 58 },
  sora: { sw: 12, ar: 4, l1: 16, l2: 15, leg: 42 },
  leo: { sw: 17, ar: 4.8, l1: 20, l2: 18, leg: 54 },
};
const HIP = 128;

// Two-bone arm: shoulder S, hand target T, bend +1/−1 picks the elbow side.
function ik(S, T, l1, l2, bend) {
  const dx = T[0] - S[0], dy = T[1] - S[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01), base = Math.atan2(dy, dx);
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const Ev = [S[0] + l1 * Math.cos(base + bend * a), S[1] + l1 * Math.sin(base + bend * a)];
  const u = Math.atan2(T[1] - Ev[1], T[0] - Ev[0]);
  return [Ev, [Ev[0] + l2 * Math.cos(u), Ev[1] + l2 * Math.sin(u)]];
}

// Outfit pieces per character: torso (+ legs) shapes and how sleeves/hands look.
function torso(id, B) {
  const sw = B.sw, L = 60 - sw, Rr = 60 + sw;
  switch (id) {
    case 'hero': return {
      sleeve: 'short', glove: null,
      legs: (ft) => ({ color: SKIN, from: 140, sock: '#fff', shoe: '#ff3346', pants: null }),
      body: cel(`M53 86C${L + 1} 86 ${L - 1} 89 ${L - 1} 95L${L + 1.5} 126Q60 129.5 ${Rr - 1.5} 126L${Rr + 1} 95C${Rr + 1} 89 ${Rr - 1} 86 67 86Z`, '#ff8a1f', { hl: `<path d="M${L + 4} 96q2 10 1 22" stroke="${lt('#ff8a1f', 0.5)}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` })
        + `<path d="M54 86L60 94L66 86" fill="none" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><path d="M55 86.5L60 92L65 86.5" fill="none" stroke="#fff1dc" stroke-width="2"/>`
        + cel(`M${L + 1.5} 122L${L - 0.5} 142H59L60 134L61 142H${Rr + 0.5}L${Rr - 1.5} 122Z`, '#2c3a78', { s: 2.4 })
        + cel(E(60, 108, 7.6), '#fff', { w: 1.8, s: 1.6, sh: '#d8d0ee' }) + '<text x="60" y="112" class="num" text-anchor="middle">1</text>',
    };
    case 'mina': return {
      sleeve: 'puff', glove: null,
      legs: () => ({ color: SKIN, from: 138, sock: '#fff', shoe: '#c0182e', pants: null }),
      body: cel(`M54 86C${L + 1} 86 ${L - 0.5} 89 ${L} 94L${L + 2} 114L${L - 9} 142Q60 150 ${Rr + 9} 142L${Rr - 2} 114L${Rr} 94C${Rr + 0.5} 89 ${Rr - 1} 86 66 86Z`, '#ff3346', { hl: `<path d="M${L + 3} 96q1 8 1 16M${L - 4} 136q14 6 30 6" stroke="${lt('#ff3346', 0.45)}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` })
        + `<path d="M${L - 7.4} 139.6Q60 147.4 ${Rr + 7.4} 139.6" fill="none" stroke="#fff" stroke-width="2.6"/>`
        + cel('M60 88C55 86 51 87 50 90C51 95 56 96 60 92C64 96 69 95 70 90C69 87 65 86 60 88Z', '#fff', { w: 1.8, s: 1.4, sh: '#e6dcf2' })
        + cel(E(60, 99, 2.6), '#ffe14a', { w: 1.6, s: 1 }) + `<path d="M${L + 2} 114q${sw - 2} 4 ${2 * sw - 4} 0" fill="none" stroke="${dk('#ff3346', 0.5)}" stroke-width="2"/>`,
    };
    case 'jun': return {
      sleeve: 'long', glove: null, cuff: '#d4ffd8',
      legs: () => ({ color: '#2f3550', from: 128, sock: null, shoe: '#f2f4f8', pants: true }),
      body: cel(`M${L - 6} 88C${L - 12} 78 ${Rr + 12} 78 ${Rr + 6} 88Z`, '#1c9a3c', { s: 2 })
        + cel(`M53 85C${L} 85 ${L - 1.5} 89 ${L - 1} 95L${L - 1.5} 134Q60 138 ${Rr + 1.5} 134L${Rr + 1} 95C${Rr + 1.5} 89 ${Rr} 85 67 85Z`, '#22b84a', { hl: `<path d="M${L + 3} 96q1 14 0 30" stroke="${lt('#22b84a', 0.5)}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` })
        + `<path d="M${L - 1.2} 128.5Q60 132.5 ${Rr + 1.2} 128.5" fill="none" stroke="${O}" stroke-width="1.8"/>`
        + cel('M49 114h22l3 12H46z', '#1ea543', { w: 1.8, s: 1.6 }) + '<path d="M56 88v12M64 88v12" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="56" cy="101" r="1.6" fill="#fff"/><circle cx="64" cy="101" r="1.6" fill="#fff"/>',
    };
    case 'sora': return {
      sleeve: 'puff', sleeveColor: '#ffffff', glove: null,
      legs: () => ({ color: SKIN, from: 136, sock: '#27336b', sockFrom: 0.45, shoe: '#7a4a2a', pants: null }),
      body: cel(`M54 86C${L + 1} 86 ${L - 0.5} 89 ${L} 94L${L + 1} 116H${Rr - 1}L${Rr} 94C${Rr + 0.5} 89 ${Rr - 1} 86 66 86Z`, '#ffffff', { sh: '#d4d8f2' })
        + cel(`M${L + 1} 112L${L - 7} 140Q60 147 ${Rr + 7} 140L${Rr - 1} 112Z`, '#2f7bff', { hl: `<path d="M${L - 2} 134q12 6 26 6" stroke="${lt('#2f7bff', 0.45)}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` })
        + cel('M52 98h16v15H52z', '#2f7bff', { w: 2, s: 1.6 })
        + `<path d="M53 98L${L + 2} 88M67 98L${Rr - 2} 88" stroke="${O}" stroke-width="4.6" stroke-linecap="round"/><path d="M53 98L${L + 2} 88M67 98L${Rr - 2} 88" stroke="#2f7bff" stroke-width="2.4" stroke-linecap="round"/>`
        + cel(E(54.5, 101, 1.8), '#ffd21a', { w: 1.4, s: 0.8 }) + cel(E(65.5, 101, 1.8), '#ffd21a', { w: 1.4, s: 0.8 })
        + cel('M60 88l-6-3v6zM60 88l6-3v6z', '#ff6aa0', { w: 1.6, s: 1 }),
    };
    case 'leo': return {
      sleeve: 'long', glove: '#ffffff', cuff: '#ffffff',
      legs: () => ({ color: '#3c2470', from: 128, sock: null, shoe: '#1e1a2e', pants: true }),
      body: cel(`M53 85C${L} 85 ${L - 2} 89 ${L - 1.5} 96L${L} 136Q60 140 ${Rr} 136L${Rr + 1.5} 96C${Rr + 2} 89 ${Rr} 85 67 85Z`, '#7b3fe0', { hl: `<path d="M${L + 3.4} 97q1 14 0 30" stroke="${lt('#7b3fe0', 0.45)}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` })
        + '<path d="M53 86L60 110L67 86Z" fill="#fff" stroke="#2a1236" stroke-width="2" stroke-linejoin="round"/>'
        + cel('M53 86L48 98L56 101L60 110Z', '#5a28b0', { w: 1.8, s: 1 }) + cel('M67 86L72 98L64 101L60 110Z', '#5a28b0', { w: 1.8, s: 1 })
        + cel('M60 92l-7-4v8zM60 92l7-4v8z', '#ffcf3a', { w: 1.8, s: 1.2 }) + cel(E(60, 92, 2.2), '#f39a12', { w: 1.4, s: 0.8 })
        + '<circle cx="60" cy="118" r="1.8" fill="#ffcf3a" stroke="#2a1236" stroke-width="1.2"/><circle cx="60" cy="127" r="1.8" fill="#ffcf3a" stroke="#2a1236" stroke-width="1.2"/>',
    };
    default: return {};
  }
}

// Legs: two limbs from the hips. kind: stand | wide | wrap (round a rope) | step (one knee up).
function legs(id, B, T, kind = 'stand') {
  const g = T.legs(), foot = HIP + B.leg;
  const hipL = [54, HIP + 4], hipR = [66, HIP + 4];
  const shapes = {
    stand: [[hipL, [53, foot - 18], [52.5, foot]], [hipR, [67, foot - 18], [67.5, foot]]],
    wide: [[hipL, [50, foot - 18], [47, foot]], [hipR, [70, foot - 18], [73, foot]]],
    wrap: [[hipL, [44, HIP + B.leg * 0.45], [57, HIP + B.leg * 0.78]], [hipR, [67, foot - 22], [63, foot - 4]]],
    step: [[hipL, [52, foot - 18], [51, foot]], [hipR, [72, HIP + B.leg * 0.45], [70, foot - 10]]],
  }[kind];
  const r = id === 'jun' || id === 'leo' ? 5 : 4.4;
  return shapes.map((pts) => {
    const end = pts.at(-1), prev = pts.at(-2);
    const ang = Math.atan2(end[1] - prev[1], end[0] - prev[0]) / D - 90;
    let s = limb(pts, r, g.pants ? g.color : SKIN);
    if (g.sock) {
      const k = g.sockFrom ?? 0.75, a = pts.at(-2), b = end;
      s += limb([[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], b], r + 0.3, g.sock);
    }
    const toe = end[0] < 60 ? -1 : 1;
    s += `<g transform="translate(${f1(end[0])} ${f1(end[1] + 2)}) rotate(${f1(ang * 0.3)})">${cel(`M${-6 + toe * 1.5} -3C${-6 + toe * 1.5} -6 ${5 + toe * 1.5} -6 ${5 + toe * 2} -2.4L${7 * toe + (toe < 0 ? 1 : -1)} 2.6Q0 4.6 ${-7 * toe} 2.6Z`, g.shoe, { w: 2.2, s: 1.6 })}<path d="M-4 0.6h8" stroke="#fff" stroke-width="1.4" opacity=".7"/></g>`;
    return s;
  }).join('');
}

// One arm: sleeve per outfit, the hand from the shared set. A: { to:[x,y], bend, hand, front }.
function arm(id, B, T, side, A, P) {
  const S = [60 + side * (B.sw - 3), 93];
  const [Ev, W] = ik(S, A.to, B.l1, B.l2, A.bend ?? -side);
  const sc = T.sleeveColor ?? P.outfit[0], skinC = SKIN;
  let s = '';
  if (T.sleeve === 'long') {
    s += limb([S, Ev, W], B.ar + 0.4, sc);
    s += limb([[W[0] + (Ev[0] - W[0]) * 0.18, W[1] + (Ev[1] - W[1]) * 0.18], W], B.ar + 0.9, T.cuff ?? lt(sc));
  } else {
    s += limb([S, Ev, W], B.ar, skinC);
    const m = [S[0] + (Ev[0] - S[0]) * (T.sleeve === 'puff' ? 0.5 : 0.6), S[1] + (Ev[1] - S[1]) * (T.sleeve === 'puff' ? 0.5 : 0.6)];
    s += limb([S, m], B.ar + (T.sleeve === 'puff' ? 2.6 : 1.4), sc);
  }
  s += placeHand(A.hand ?? 'open', W, Ev, side, T.glove ?? skinC, (B.ar / 4.3) * 0.95);
  return { svg: s, W, Ev };
}

// Full figure. o: { face, l: arm, r: arm, legs, tilt (head), lean (body), item(W) extras, after (drawn on top) }
function figure(id, o) {
  const P = CAST[id], B = BODY[id], T = torso(id, B);
  const lift = 194 - (HIP + B.leg);
  const arms = [['l', -1], ['r', 1]].map(([k, side]) => (o[k] ? { ...arm(id, B, T, side, o[k], P), front: o[k].front, back: o[k].back, item: o[k].item } : null));
  const draw = (pred) => arms.filter((a) => a && pred(a)).map((a) => a.svg + (a.item ? a.item(a.W, a.Ev) : '')).join('');
  const neck = limb([[60, 72], [60, 89]], 4.2, SKIN) + `<path d="M56 79q4 4 8 0" stroke="${SKIN_SH}" stroke-width="3.4" stroke-linecap="round"/>`;
  const hd = `<g transform="rotate(${o.tilt ?? 0} 60 80) translate(20 4.8) scale(.8)">${head(P, o.face ?? 'happy')}</g>`;
  return `<g transform="translate(0 ${f1(lift)})">${shadowBlob(60, HIP + B.leg + 4, 30, 4.4)}
    <g transform="rotate(${o.lean ?? 0} 60 ${HIP + B.leg})">${o.under ?? ''}${draw((a) => a.back)}${o.noLegs ? '' : legs(id, B, T, o.legs)}${neck}${T.body}${draw((a) => !a.front && !a.back)}${hd}${o.mid ?? ''}${draw((a) => a.front)}${o.after ?? ''}</g></g>`;
}
const VB = '0 0 120 200';

// ── Hero (하루) ──────────────────────────────────────────
export function heroHead(face = 'happy') { return `<g class="hero-head">${head(CAST.hero, face)}</g>`; }
export const hero = (face = 'happy') => svg('0 0 100 100', heroHead(face), 'char');

const micItem = (W, Ev) => {
  const a = Math.atan2(W[1] - Ev[1], W[0] - Ev[0]) / D;
  return `<g transform="translate(${f1(W[0])} ${f1(W[1])}) rotate(${f1(a + 90 + 180)})"><g transform="translate(0 -4)">${cel(R(-2.6, -2, 5.2, 18, 2.6), '#2b2e38', { w: 2, s: 1.4 })}${cel(E(0, -4.6, 5.6), '#c9ced6', { w: 2.2, s: 1.8 })}<path d="M-4 -6h8M-4 -3.4h8" stroke="#7d828c" stroke-width="1"/></g></g>`;
};
// Title: 하루 with a microphone, the other hand waving.
export const heroMic = () => svg(VB, figure('hero', {
  face: 'happy', l: { to: [26, 62], hand: 'open', bend: 1 }, r: { to: [72, 92], hand: 'fist', bend: 1, item: micItem, front: true },
}) + sparkleP(14, 50, 5, '#ffe14a'), 'char fig');

// An open hand on its sleeve (bubble clap, rope grip cards, digging, card faces), pointing up.
// arm: the forearm runs on far past the bottom edge (bubble: the player's own arms from off screen).
export const handArt = (skin = SKIN, cuff = CAST.hero.outfit[0], { kind = 'open', arm = false } = {}) => svg('0 0 64 64', `
  ${arm ? limb([[32, 58], [32, 420]], 9, skin) + limb([[32, 76], [32, 420]], 11.5, cuff) : cel(R(19, 50, 26, 13, 4), cuff, { w: 2.4, s: 2 })}
  <g transform="translate(32 54) rotate(180)">${handG(kind, skin, 2.7, 2.6, 180)}</g>`, `pawsvg${arm ? ' armsvg' : ''}`);

// 하루 behind a pro camera, both hands on its sides, a finger on the shutter (.finger presses on a shot).
export const heroCamera = () => svg('0 -22 140 154', `
  <g transform="translate(10 -36)">${figure('hero', { face: 'focus', noLegs: true, l: { to: [8, 132], hand: 'fist', bend: 1 }, r: { to: [112, 132], hand: 'fist', bend: -1 } })}</g>
  ${cel(R(57, 50, 28, 16, 3), '#30333f', { w: 2.8 })}
  <rect x="61" y="53.5" width="20" height="9" rx="2" fill="#fff8d0" class="bulb"/>
  ${cel(R(65, 64, 12, 8, 1), '#5a5f6e', { w: 2.2 })}
  ${cel(R(16, 70, 108, 54, 13), '#3a3e4c', { w: 3, hl: '<path d="M24 80h92" stroke="#6d7488" stroke-width="6" stroke-linecap="round"/>' })}
  ${cel(R(24, 64, 26, 12, 4), '#6a7082', { w: 2.4, s: 1.6 })}
  ${cel(E(104, 66, 5, 3.4), '#ff3346', { w: 2, s: 1.4 })}
  ${cel(E(70, 98, 24), '#1c1f2a', { w: 3, s: 2 })}
  <circle cx="70" cy="98" r="17" fill="#0e1018" stroke="#7a8194" stroke-width="3"/>
  <circle cx="70" cy="98" r="11.5" fill="url(#lens)"/><circle cx="70" cy="98" r="4.6" fill="#070818"/>
  <ellipse cx="63" cy="91" rx="5" ry="3.4" fill="#fff" opacity=".9" transform="rotate(-35 63 91)"/><circle cx="77" cy="105" r="2" fill="#fff" opacity=".6"/>
  <g transform="translate(20 92) rotate(-70) scale(-1 1)">${handG('fist', SKIN, 1.25, 2.2, -70, -1)}</g>
  <g class="finger"><g transform="translate(108 40) rotate(12)">${handG('point', SKIN, 1.25, 2.2, 12)}</g></g>`, 'cam');

// 하루 on the rope, front on, hugging it: three frames — reach with the left (data-side 0), reach with the
// right (2), both hands together (rest). The rope itself is the view's own element running behind (x 60).
const climbArms = (hi) => {
  const top = [60, 86], low = [60, 112];
  const L = hi === 'l' ? top : hi === 'r' ? low : [60, 100], Rh = hi === 'r' ? top : hi === 'l' ? low : [60, 106];
  return { l: { to: L, hand: 'fist', bend: -1, front: true }, r: { to: Rh, hand: 'fist', bend: 1, front: true } };
};
const ROPE_SEG = `<path d="M60 82V150" stroke="${O}" stroke-width="10.5" stroke-linecap="round"/><path d="M60 82V150" stroke="#d9a35a" stroke-width="7"/><path d="M60 82V150" stroke="#a86a2a" stroke-width="7" stroke-dasharray="3 4" transform="skewY(-30) translate(0 34.6)"/><path d="M58 82V150" stroke="#f6d49a" stroke-width="1.4"/>`;
export const heroClimber = () => svg('0 0 120 200', ['l', 'r', 'n'].map((hi) =>
  `<g class="cf cf-${hi}">${figure('hero', { face: hi === 'n' ? 'cheer' : 'effort', legs: 'wrap', mid: ROPE_SEG, ...climbArms(hi) })}</g>`).join('')
  + `<g class="cf cf-s">${figure('hero', { face: 'shock', legs: 'stand', l: { to: [28, 70], hand: 'open', bend: 1 }, r: { to: [92, 70], hand: 'open', bend: -1 } })}</g>`, 'climbsvg char fig');

// 하루 digging: shovel up (rest) / shovel driven down (on a hit).
const shovel = (x1, y1, x2, y2) => {
  const a = Math.atan2(y2 - y1, x2 - x1) / D - 90;
  return `<g transform="translate(${x2} ${y2}) rotate(${f1(a)})">${cel(R(-2, -54, 4, 52, 2), '#a8703a', { w: 2, s: 1.4 })}${cel(R(-6, -60, 12, 7, 3), '#5a3a1e', { w: 2, s: 1.2 })}${cel('M-9 -2h18v10q0 10-9 14-9-4-9-14z', '#c9ced6', { w: 2.4, s: 2.2, hl: '<path d="M-6 2v8" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' })}</g>`;
};
export const heroDigger = () => svg('0 0 120 200',
  `<g class="df df-up">${figure('hero', { face: 'focus', legs: 'wide', under: shovel(86, 84, 100, 36), l: { to: [80, 88], hand: 'fist', bend: 1, front: true }, r: { to: [92, 78], hand: 'fist', bend: -1, front: true } })}</g>`
  + `<g class="df df-hit">${figure('hero', { face: 'effort', legs: 'wide', lean: 4, l: { to: [56, 116], hand: 'fist', bend: 1, front: true }, r: { to: [66, 122], hand: 'fist', bend: -1, front: true }, mid: shovel(61, 119, 64, 166) })}</g>`, 'digsvg char fig');

// 하루 holding a stopwatch in both hands: ready / thumb pressed (.press on the view).
const watchItem = `<g class="sw">${cel(E(60, 114, 12.5), '#fff', { w: 2.8, s: 2, sh: '#d8d4ee' })}${cel(R(56.4, 97, 7.2, 5.6, 2), '#ff3346', { w: 2, s: 1 })}<circle cx="60" cy="114" r="9" fill="none" stroke="#c8c0e0" stroke-width="1.2"/><path d="M60 114v-7M60 114l5 3" stroke="${O}" stroke-width="2.2" stroke-linecap="round"/></g>`;
export const heroWatch = () => svg(VB, figure('hero', {
  face: 'focus', mid: watchItem, l: { to: [50, 121], hand: 'fist', bend: 1, front: true }, r: { to: [65, 101], hand: 'point', bend: -1, front: true },
}), 'watchsvg char fig');

// ── Friends (photo subjects) ──────────────────────────────
// Body poses per expression, so each reads from its silhouette too.
const POSES = {
  smile: { l: { to: [36, 120], hand: 'fist', bend: 1 }, r: { to: [96, 60], hand: 'v', bend: 1, front: true } },
  turn: { l: { to: [40, 128], hand: 'open' }, r: { to: [80, 126], hand: 'open' }, tilt: -5 },
  blink: { l: { to: [58, 122], hand: 'fist', bend: 1, front: true }, r: { to: [62, 124], hand: 'open', bend: -1, front: true } },
  yawn: { l: { to: [38, 86], hand: 'open', bend: 1, front: true }, r: { to: [100, 50], hand: 'open', bend: 1 }, tilt: 4 },
  tongue: { l: { to: [26, 60], hand: 'open', bend: 1, front: true }, r: { to: [94, 60], hand: 'open', bend: -1, front: true } },
  doze: { l: { to: [44, 134], hand: 'open', bend: -1 }, r: { to: [76, 134], hand: 'open', bend: 1 }, tilt: 14, lean: 3 },
  look: { l: { to: [40, 126], hand: 'open' }, r: { to: [110, 82], hand: 'point', bend: 1 } },
};
export function friend(i, pose, body = false) {
  const id = ORDER[i], P = CAST[id];
  if (!body) return svg('0 -6 100 104', `${head(P, pose)}${pose === 'smile' ? sparkleP(90, 18, 7, '#ffe14a') : ''}`, `friend char pose-${pose}`);
  const ps = POSES[pose] ?? POSES.turn;
  return svg(VB, figure(id, { face: pose, ...ps, legs: pose === 'smile' ? 'step' : 'stand' })
    + (pose === 'smile' ? sparkleP(104, 30, 7, '#ffe14a') + sparkleP(14, 70, 5, '#fff') : ''), `friend char fig pose-${pose}`);
}

// ── 레오, the MC (rock-paper-scissors) ──────────────────────
// Mic at his mouth, the other gloved hand held out toward the hand he plays. tease: hand on hip, wink.
export function host(mood = 'happy') {
  const mic = { to: [50, 92], hand: 'fist', bend: -1, item: micItem, front: true };
  const other = mood === 'tease' ? { to: [76, 122], hand: 'fist', bend: -1 } : { to: [112, 84], hand: 'open', bend: 1 };
  return svg(VB, figure('leo', { face: mood, l: mic, r: other, legs: 'wide' }), 'host-art char fig');
}

// The host's glove hands, big, pointing up: 0 scissors, 1 rock, 2 paper. Same hand set, white gloves.
export function hand(h, color = '#ffffff') {
  const kind = ['v', 'fist', 'open'][h] ?? 'open';
  return svg('0 0 100 100', cel(R(32, 80, 36, 16, 5), '#7b3fe0', { w: 3, s: 2.6 }) + `<path d="M36 86h28" stroke="#c8a8ff" stroke-width="2.4" stroke-linecap="round"/>`
    + `<g transform="translate(50 84) rotate(180)">${handG(kind, color, kind === 'open' ? 4 : 4.4, 3, 180)}</g>`, 'hand');
}
