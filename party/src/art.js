// SVG art in the mock-up's style: thick dark outlines, flat cel colours, big shiny eyes, sparkles.
const O = '#2a1640'; // outline

const svg = (vb, body, cls = '') => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;

// Anime eyes: dark iris + two highlights.
const eye = (x, y, r = 7) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r * 0.8}" ry="${r}" fill="${O}"/><circle cx="${x + r * 0.25}" cy="${y - r * 0.4}" r="${r * 0.32}" fill="#fff"/><circle cx="${x - r * 0.3}" cy="${y + r * 0.35}" r="${r * 0.15}" fill="#fff"/>`;
const shut = (x, y, w = 7) => `<path d="M${x - w} ${y}q${w} ${-w * 0.8} ${w * 2} 0" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`;
const line = (x, y, w = 7) => `<path d="M${x - w} ${y}h${w * 2}" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`;
const blush = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="3.4" fill="#ff7fa8" opacity=".65"/>`;

// ── Papadog ────────────────────────────────────────────────
export function dogHead(face = 'happy') {
  const eyes = face === 'blink' ? shut(38, 47) + shut(62, 47) : face === 'focus' ? line(38, 46, 6) + line(62, 46, 6) : eye(38, 46) + eye(62, 46);
  const mouth = face === 'ouch'
    ? `<ellipse cx="50" cy="66" rx="6" ry="5" fill="#7a1530" stroke="${O}" stroke-width="2.5"/>`
    : `<path d="M50 60v4M50 64q-6 6-11 1M50 64q6 6 11 1" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>`;
  return `<g class="dog-head">
    <path d="M22 26C8 26 4 52 10 64c4 8 14 7 17-1l6-28z" fill="#7a4a2b" stroke="${O}" stroke-width="3"/>
    <path d="M78 26c14 0 18 26 12 38-4 8-14 7-17-1l-6-28z" fill="#7a4a2b" stroke="${O}" stroke-width="3"/>
    <ellipse cx="50" cy="48" rx="31" ry="29" fill="#e0a868" stroke="${O}" stroke-width="3"/>
    <ellipse cx="62" cy="41" rx="10" ry="9" fill="#c0844c"/>
    <ellipse cx="50" cy="62" rx="17" ry="12" fill="#fff1dc"/>
    ${eyes}${blush(29, 57)}${blush(71, 57)}
    <ellipse cx="50" cy="56" rx="6" ry="4.2" fill="${O}"/><circle cx="48" cy="54.6" r="1.4" fill="#fff"/>
    ${mouth}
  </g>`;
}
const bowtie = (x, y) => `<path d="M${x} ${y}l-11-6v12zM${x} ${y}l11-6v12z" fill="#ffcf3a" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="3" fill="#f39a12" stroke="${O}" stroke-width="2"/>`;

export const dog = (face = 'happy') => svg('0 0 100 100', dogHead(face));

// Papadog behind a pro camera with a flash unit on top (group photo). The .bulb lights on a shot.
export const dogCamera = () => svg('0 0 140 120', `
  <g transform="translate(25 0) scale(.9)">${dogHead('focus')}</g>
  <rect x="58" y="40" width="26" height="16" rx="3" fill="#2b2e38" stroke="${O}" stroke-width="3"/>
  <rect x="61" y="43" width="20" height="9" rx="2" fill="#fff8d0" class="bulb"/>
  <rect x="66" y="55" width="10" height="9" fill="#555a68" stroke="${O}" stroke-width="2.6"/>
  <rect x="18" y="62" width="104" height="52" rx="12" fill="#3b3f4c" stroke="${O}" stroke-width="3.4"/>
  <rect x="18" y="62" width="104" height="14" rx="7" fill="#525867"/>
  <rect x="26" y="56" width="26" height="12" rx="4" fill="#5d6373" stroke="${O}" stroke-width="2.8"/>
  <circle cx="104" cy="70" r="5" fill="#ff3340" stroke="${O}" stroke-width="2.4"/>
  <circle cx="70" cy="90" r="24" fill="#20232e" stroke="${O}" stroke-width="3.4"/>
  <circle cx="70" cy="90" r="17" fill="#121420" stroke="#6a7080" stroke-width="3"/>
  <circle cx="70" cy="90" r="10" fill="#3d5cff"/><circle cx="70" cy="90" r="5" fill="#0c1240"/>
  <circle cx="64" cy="84" r="4" fill="#fff" opacity=".9"/><circle cx="76" cy="96" r="1.8" fill="#fff" opacity=".7"/>
  <ellipse cx="16" cy="96" rx="11" ry="10" fill="#e0a868" stroke="${O}" stroke-width="3"/>
  <ellipse cx="124" cy="96" rx="11" ry="10" fill="#e0a868" stroke="${O}" stroke-width="3"/>`, 'cam');

// ── Friends (cat, rabbit, bear) ───────────────────────────
const FRIENDS = [
  { name: '고양이', fur: '#ffb860', inner: '#fff1dc', ears: (c) => `<path d="M22 30l4-24 18 14zM78 30l-4-24-18 14z" fill="${c}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><path d="M27 24l2-10 8 7zM73 24l-2-10-8 7z" fill="#ff9fb8"/>` },
  { name: '토끼', fur: '#ffffff', inner: '#fff', ears: (c) => `<rect x="28" y="-14" width="15" height="42" rx="7.5" fill="${c}" stroke="${O}" stroke-width="3" transform="rotate(-8 35 20)"/><rect x="57" y="-14" width="15" height="42" rx="7.5" fill="${c}" stroke="${O}" stroke-width="3" transform="rotate(8 65 20)"/><rect x="32" y="-8" width="7" height="30" rx="3.5" fill="#ffb3c8" transform="rotate(-8 35 20)"/><rect x="61" y="-8" width="7" height="30" rx="3.5" fill="#ffb3c8" transform="rotate(8 65 20)"/>` },
  { name: '곰', fur: '#a8683c', inner: '#e8c29a', ears: (c) => `<circle cx="24" cy="24" r="11" fill="${c}" stroke="${O}" stroke-width="3"/><circle cx="76" cy="24" r="11" fill="${c}" stroke="${O}" stroke-width="3"/><circle cx="24" cy="24" r="5" fill="#e8c29a"/><circle cx="76" cy="24" r="5" fill="#e8c29a"/>` },
];
export const friendName = (i) => FRIENDS[i].name;

// Poses: smile, turn, blink, yawn, look, tongue, doze.
export function friend(i, pose, body = false) {
  const f = FRIENDS[i];
  const lookX = pose === 'look' ? 9 : 0;
  let eyes, mouth, extra = '';
  switch (pose) {
    case 'smile': eyes = shut(38, 50) + shut(62, 50); mouth = `<path d="M40 63q10 12 20 0z" fill="#c72c4c" stroke="${O}" stroke-width="2.6" stroke-linejoin="round"/>`; extra = sparkle(86, 16, 7, '#ffe14a'); break;
    case 'turn': eyes = `<path d="M31 50h14M55 50h14" stroke="${O}" stroke-width="3" stroke-linecap="round"/>` + `<ellipse cx="38" cy="52" rx="4" ry="2.6" fill="${O}"/><ellipse cx="62" cy="52" rx="4" ry="2.6" fill="${O}"/>`; mouth = `<path d="M43 64q7 5 14 0" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>`; break;
    case 'blink': eyes = line(38, 50, 6) + line(62, 50, 6); mouth = `<path d="M45 65h10" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>`; break;
    case 'yawn': eyes = `<path d="M31 47l7 4 7-4M55 47l7 4 7-4" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`; mouth = `<ellipse cx="50" cy="67" rx="8" ry="10" fill="#7a1530" stroke="${O}" stroke-width="2.6"/>`; break;
    case 'tongue': eyes = shut(38, 50) + `<path d="M56 46l12 8M68 46l-12 8" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`; mouth = `<path d="M42 63h16" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/><path d="M46 63v6a4 4 0 0 0 8 0v-6" fill="#ff6b8a" stroke="${O}" stroke-width="2.4"/>`; break;
    case 'doze': eyes = `<path d="M31 51q7 4 14 0M55 51q7 4 14 0" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`; mouth = `<ellipse cx="50" cy="66" rx="3" ry="2.4" fill="${O}"/>`; extra = `<text x="74" y="22" class="zzz">Zzz</text><circle cx="60" cy="69" r="5" fill="#bfe6ff" stroke="${O}" stroke-width="1.6" opacity=".9"/>`; break;
    case 'look': default: eyes = eye(38 + lookX, 50, 6) + eye(62 + lookX, 50, 6); mouth = `<path d="M${46 + lookX} 65h8" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>`;
  }
  return svg(body ? '0 -16 100 156' : '0 -16 100 116', `${body ? friendBody(i, pose) : ''}${f.ears(f.fur)}
    <ellipse cx="50" cy="54" rx="31" ry="28" fill="${f.fur}" stroke="${O}" stroke-width="3"/>
    <ellipse cx="50" cy="64" rx="15" ry="10" fill="${f.inner}"/>
    ${eyes}${pose === 'smile' || pose === 'turn' ? blush(29, 60) + blush(71, 60) : ''}
    <ellipse cx="50" cy="58" rx="4" ry="3" fill="${O}"/>${mouth}${extra}${body && pose === 'smile' ? vsign(i) : ''}`, `friend pose-${pose}`);
}

// Stage outfits under the heads (group photo): cat = pink dress, rabbit = blue overalls, bear = yellow shirt + bow.
const OUTFIT = [['#ff4f9a', '#ffd1e6'], ['#3d8bff', '#bfe0ff'], ['#ffc531', '#fff2b8']];
function friendBody(i, pose) {
  const f = FRIENDS[i], [c, l] = OUTFIT[i];
  const paw = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="7.5" fill="${f.fur}" stroke="${O}" stroke-width="2.8"/>`;
  const armL = `<path d="M30 96q-10 12-8 28" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"/><path d="M30 96q-10 12-8 28" fill="none" stroke="${c}" stroke-width="7.5" stroke-linecap="round"/>${paw(22, 126)}`;
  const armR = pose === 'smile' ? `<path d="M70 96q14-6 18-24" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"/><path d="M70 96q14-6 18-24" fill="none" stroke="${c}" stroke-width="7.5" stroke-linecap="round"/>`
    : `<path d="M70 96q10 12 8 28" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"/><path d="M70 96q10 12 8 28" fill="none" stroke="${c}" stroke-width="7.5" stroke-linecap="round"/>${paw(78, 126)}`;
  const deco = i === 0 ? `<path d="M36 112q14 8 28 0" fill="none" stroke="${l}" stroke-width="3"/><circle cx="50" cy="94" r="4" fill="#ffe14a" stroke="${O}" stroke-width="2"/>`
    : i === 1 ? `<rect x="38" y="98" width="24" height="16" rx="4" fill="${l}" stroke="${O}" stroke-width="2.4"/><circle cx="38" cy="96" r="2.6" fill="#ffe14a" stroke="${O}" stroke-width="1.6"/><circle cx="62" cy="96" r="2.6" fill="#ffe14a" stroke="${O}" stroke-width="1.6"/>`
    : bowtie(50, 92);
  return `<path d="M28 140c0-30 6-50 22-50s22 20 22 50z" fill="${c}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M36 98q14 6 28 0" fill="none" stroke="${l}" stroke-width="3" opacity=".9"/>${deco}${armL}${armR}`;
}
// Raised paw making a V (drawn over the head layer so it is never hidden by the ear).
const vsign = (i) => `<g transform="translate(89 66) rotate(14)"><rect x="-7" y="-20" width="6" height="16" rx="3" fill="${FRIENDS[i].fur}" stroke="${O}" stroke-width="2.4"/><rect x="1" y="-20" width="6" height="16" rx="3" fill="${FRIENDS[i].fur}" stroke="${O}" stroke-width="2.4" transform="rotate(16 4 -4)"/><ellipse cx="0" cy="0" rx="9" ry="8" fill="${FRIENDS[i].fur}" stroke="${O}" stroke-width="2.8"/></g>` + sparkle(96, 34, 6, '#fff');

// ── Effects ────────────────────────────────────────────────
export const sparkle = (x, y, r, c = '#fff') => `<path d="M${x} ${y - r}q${r * 0.18} ${r * 0.82} ${r} ${r}q${-r * 0.82} ${r * 0.18} ${-r} ${r}q${-r * 0.18} ${-r * 0.82} ${-r} ${-r}q${r * 0.82} ${-r * 0.18} ${r} ${-r}z" fill="${c}"/>`;
export const star = (c = '#ffe14a') => svg('0 0 40 40', `<path d="M20 2l5 12 13 1-10 8 3 13-11-7-11 7 3-13L2 15l13-1z" fill="${c}" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>`);

// ── Props ──────────────────────────────────────────────────
export const bubble = () => svg('0 0 60 60', `
  <circle cx="30" cy="30" r="26" fill="url(#bb)" stroke="#fff" stroke-width="2.4"/>
  <path d="M10 34a20 20 0 0 0 30 15" fill="none" stroke="#ffb3e6" stroke-width="3" stroke-linecap="round" opacity=".8"/>
  <path d="M44 14a20 20 0 0 1 6 12" fill="none" stroke="#a8fff2" stroke-width="3" stroke-linecap="round" opacity=".85"/>
  <path d="M15 22q4-9 13-11" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><circle cx="14" cy="30" r="2.4" fill="#fff"/><circle cx="41" cy="42" r="3" fill="#fff" opacity=".8"/>`, 'bub');
export const bee = () => svg('0 0 64 56', `
  <ellipse cx="24" cy="14" rx="12" ry="9" fill="#e8f7ff" stroke="${O}" stroke-width="2.4" opacity=".95" class="wing"/>
  <ellipse cx="40" cy="12" rx="12" ry="9" fill="#e8f7ff" stroke="${O}" stroke-width="2.4" opacity=".95" class="wing"/>
  <path d="M54 34l9 3-9 3z" fill="${O}"/>
  <ellipse cx="32" cy="34" rx="22" ry="16" fill="#ffd21a" stroke="${O}" stroke-width="3"/>
  <path d="M24 19v30M34 18v32M44 21v26" stroke="${O}" stroke-width="5"/>
  <path d="M12 22l9 5M14 18q-4-8-9-8M22 19q0-8 4-12" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>
  ${eye(18, 31, 5)}<path d="M15 42q4-3 8 0" fill="none" stroke="${O}" stroke-width="2.2" stroke-linecap="round"/>`, 'bee');

export const FRUIT_COLORS = ['#ff3b4a', '#38d158', '#3a7bff'];
export const fruit = (lane) => [
  svg('0 0 60 60', `<path d="M30 16c-10-7-25-2-24 15 1 16 12 25 18 25 3 0 4-2 6-2s3 2 6 2c6 0 17-9 18-25 1-17-14-22-24-15z" fill="#ff3b4a" stroke="${O}" stroke-width="3"/><path d="M30 16q2-10 8-12" fill="none" stroke="#6b3a1c" stroke-width="3.4" stroke-linecap="round"/><path d="M33 9q9-6 14 1-8 5-14-1z" fill="#3fcf5b" stroke="${O}" stroke-width="2"/><path d="M14 26q3-7 9-8" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>`, 'fruit'),
  svg('0 0 60 60', `<path d="M30 8c-6 0-8 7-9 13-6 4-12 10-12 20 0 11 9 17 21 17s21-6 21-17c0-10-6-16-12-20-1-6-3-13-9-13z" fill="#5fe36f" stroke="${O}" stroke-width="3"/><path d="M30 8q1-5 5-6" fill="none" stroke="#6b3a1c" stroke-width="3.4" stroke-linecap="round"/><path d="M17 36q1-8 7-11" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>`, 'fruit'),
  svg('0 0 60 60', `<circle cx="20" cy="38" r="12" fill="#3a7bff" stroke="${O}" stroke-width="3"/><circle cx="40" cy="38" r="12" fill="#2f66e0" stroke="${O}" stroke-width="3"/><circle cx="30" cy="22" r="12" fill="#4b8dff" stroke="${O}" stroke-width="3"/><path d="M26 18l4 3 4-3" fill="none" stroke="${O}" stroke-width="2"/><circle cx="16" cy="34" r="3" fill="#fff" opacity=".8"/><circle cx="26" cy="18" r="3" fill="#fff" opacity=".8"/>`, 'fruit'),
][lane];

export const basket = (c = '#ff3340') => svg('0 0 100 66', `
  <path d="M22 20q28-26 56 0" fill="none" stroke="${O}" stroke-width="8" stroke-linecap="round"/>
  <path d="M22 20q28-26 56 0" fill="none" stroke="#e8a14d" stroke-width="4" stroke-linecap="round"/>
  <path d="M8 22h84l-10 40H18z" fill="#d9883a" stroke="${O}" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M13 34h74M16 47h68M30 22l-3 40M43 22l-1 40M57 22l1 40M70 22l3 40" stroke="#a85f22" stroke-width="2.6"/>
  <path d="M13 34h74" stroke="#f6c27a" stroke-width="1.4" opacity=".8"/>
  <rect x="4" y="15" width="92" height="12" rx="6" fill="#f2a84e" stroke="${O}" stroke-width="3.2"/>
  <path d="M10 19h80" stroke="#ffd89a" stroke-width="2.4" stroke-linecap="round"/>
  <rect x="36" y="38" width="28" height="14" rx="5" fill="${c}" stroke="${O}" stroke-width="2.6"/>
  <path d="M40 42h12" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`, 'basket');

// Raccoon glove hands: 0 scissors, 1 rock, 2 paper.
export function hand(h, color = '#ffffff') {
  const fist = `<rect x="22" y="44" width="56" height="44" rx="18" fill="${color}" stroke="${O}" stroke-width="3.4"/>`;
  const knuckles = `<path d="M36 52v10M50 51v11M64 52v10" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>`;
  const thumb = `<path d="M24 66q-12-4-10 8 2 10 16 8" fill="${color}" stroke="${O}" stroke-width="3.2"/>`;
  const finger = (x, y, h2, rot = 0) => `<rect x="${x}" y="${y}" width="15" height="${h2}" rx="7.5" fill="${color}" stroke="${O}" stroke-width="3.2" transform="rotate(${rot} ${x + 7} ${y + h2})"/>`;
  const cuff = `<rect x="26" y="84" width="48" height="14" rx="5" fill="#8f6bff" stroke="${O}" stroke-width="3"/>`;
  const body = h === 1 ? fist + knuckles + thumb
    : h === 0 ? finger(31, 8, 42, -12) + finger(52, 8, 42, 12) + fist + `<path d="M58 54v9M68 55v8" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>` + thumb
    : finger(25, 16, 36, -14) + finger(38, 6, 44, -4) + finger(51, 6, 44, 4) + finger(63, 14, 38, 14) + `<rect x="22" y="40" width="56" height="48" rx="18" fill="${color}" stroke="${O}" stroke-width="3.4"/>` + `<path d="M24 62q-16-8-14 6 2 8 18 6" fill="${color}" stroke="${O}" stroke-width="3.2"/>`;
  return svg('0 0 100 100', body + cuff, 'hand');
}
export const raccoon = () => svg('0 0 100 130', `
  <path d="M22 130c0-26 10-38 28-38s28 12 28 38z" fill="#7b3fe0" stroke="${O}" stroke-width="3"/>
  <path d="M50 92l-10 38M50 92l10 38" stroke="#fff" stroke-width="6"/><path d="M50 92l-10 38M50 92l10 38" fill="none" stroke="${O}" stroke-width="2"/>
  ${bowtie(50, 100)}
  <rect x="74" y="88" width="8" height="26" rx="4" fill="#2b2e38" stroke="${O}" stroke-width="2.6" transform="rotate(18 78 100)"/>
  <circle cx="72" cy="84" r="8" fill="#c9ced6" stroke="${O}" stroke-width="2.8"/><path d="M67 82h10M67 86h10" stroke="#7d828c" stroke-width="1.6"/>
  <ellipse cx="82" cy="110" rx="8" ry="7" fill="#9a96a6" stroke="${O}" stroke-width="2.8"/>
  <path d="M18 30l6-22 16 16zM82 30l-6-22-16 16z" fill="#6e6a78" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M24 26l2-10 7 7zM76 26l-2-10-7 7z" fill="#ff9fb8"/>
  <ellipse cx="50" cy="52" rx="34" ry="30" fill="#9a96a6" stroke="${O}" stroke-width="3"/>
  <path d="M16 50q16-14 34-2 18-12 34 2-8 14-34 6-26 8-34-6z" fill="#3a3646"/>
  ${eye(36, 50, 6)}${eye(64, 50, 6)}
  <ellipse cx="50" cy="66" rx="14" ry="10" fill="#fff"/><ellipse cx="50" cy="61" rx="5" ry="3.6" fill="${O}"/>
  <path d="M44 69q6 4 12 0" fill="none" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M30 22q-3-10 6-14 4 6 2 12" fill="#ffd21a" stroke="${O}" stroke-width="2.4"/>`, 'raccoon');
export const tongueOut = `<path d="M46 70v8a4 4 0 0 0 8 0v-8" fill="#ff6b8a" stroke="${O}" stroke-width="2.4"/>`;

export const bone = () => svg('0 0 60 30', `<path d="M14 9a6 6 0 1 1 3-6 6 6 0 1 1 9 4h8a6 6 0 1 1 9-4 6 6 0 1 1 3 6 6 6 0 1 1-3 6 6 6 0 1 1-9 4h-8a6 6 0 1 1-9 4 6 6 0 1 1-3-6z" fill="#fff6e0" stroke="${O}" stroke-width="2.6" transform="translate(0 4)"/>`);
export const toy = () => svg('0 0 40 40', `<circle cx="20" cy="20" r="15" fill="#ff5fa2" stroke="${O}" stroke-width="2.6"/><path d="M6 16q14 8 28 0" fill="none" stroke="#ffe14a" stroke-width="4"/>`);
export const gem = () => svg('0 0 40 40', `<path d="M8 14l6-8h12l6 8-12 20z" fill="#5fd3ff" stroke="${O}" stroke-width="2.6" stroke-linejoin="round"/><path d="M8 14h24M14 6l6 28 6-28" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/>`);

export const bell = () => svg('0 0 60 60', `<path d="M30 6a4 4 0 0 1 4 4v2c9 2 14 10 14 20v10l5 6H7l5-6V32c0-10 5-18 14-20v-2a4 4 0 0 1 4-4z" fill="#ffd21a" stroke="${O}" stroke-width="3.5" stroke-linejoin="round"/><path d="M19 30c0-6 3-10 7-12" fill="none" stroke="#fff6b0" stroke-width="3.5" stroke-linecap="round"/><circle cx="30" cy="52" r="5" fill="#e8a400" stroke="${O}" stroke-width="3.5"/>`, 'bellsvg');
export const stopwatch = () => {
  let ticks = '';
  for (let k = 0; k < 60; k++) {
    const a = (k / 60) * Math.PI * 2, big = k % 5 === 0, r1 = big ? 68 : 72;
    ticks += `<path d="M${(100 + Math.sin(a) * r1).toFixed(1)} ${(124 - Math.cos(a) * r1).toFixed(1)}L${(100 + Math.sin(a) * 77).toFixed(1)} ${(124 - Math.cos(a) * 77).toFixed(1)}" stroke="${big ? O : '#b9a98a'}" stroke-width="${big ? 4 : 2}" stroke-linecap="round"/>`;
  }
  return svg('0 0 200 220', `
  <rect x="82" y="0" width="36" height="22" rx="7" fill="#ff3340" stroke="${O}" stroke-width="4"/>
  <path d="M88 6h18" stroke="#ffb0b6" stroke-width="3.4" stroke-linecap="round"/>
  <rect x="92" y="18" width="16" height="16" fill="url(#chrome)" stroke="${O}" stroke-width="3.4"/>
  <path d="M150 38l16-16 14 14-16 16z" fill="url(#chrome)" stroke="${O}" stroke-width="3.4"/>
  <path d="M50 38L34 22 20 36l16 16z" fill="url(#chrome)" stroke="${O}" stroke-width="3.4"/>
  <circle cx="100" cy="124" r="94" fill="url(#chrome)" stroke="${O}" stroke-width="6"/>
  <circle cx="100" cy="124" r="82" fill="#fffaf0" stroke="${O}" stroke-width="3"/>
  ${ticks}
  <path d="M40 92a66 66 0 0 1 46-50" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>
  <path d="M24 70a92 92 0 0 1 26-30" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>`, 'watch');
};

// Icons on the three big buttons (white glyphs).
export const ICONS = {
  shutter: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" stroke-width="4"/><path d="M24 5l7 13M43 24l-14 1M33 40l-7-12M14 41l7-13M5 22l14 1M15 7l7 12" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>`,
  paw: `<svg viewBox="0 0 48 48" fill="currentColor"><ellipse cx="24" cy="31" rx="11" ry="9"/><ellipse cx="11" cy="20" rx="4.5" ry="6"/><ellipse cx="19" cy="12" rx="4.5" ry="6"/><ellipse cx="29" cy="12" rx="4.5" ry="6"/><ellipse cx="37" cy="20" rx="4.5" ry="6"/></svg>`,
  scissors: `<svg viewBox="0 0 48 48" fill="currentColor"><rect x="13" y="4" width="8" height="22" rx="4" transform="rotate(-12 17 26)"/><rect x="25" y="4" width="8" height="22" rx="4" transform="rotate(12 29 26)"/><rect x="11" y="24" width="26" height="20" rx="8"/></svg>`,
  rock: `<svg viewBox="0 0 48 48" fill="currentColor"><rect x="9" y="14" width="30" height="26" rx="10"/><rect x="5" y="22" width="10" height="12" rx="5"/></svg>`,
  paper: `<svg viewBox="0 0 48 48" fill="currentColor"><rect x="8" y="10" width="6" height="20" rx="3" transform="rotate(-14 11 30)"/><rect x="16" y="4" width="6" height="24" rx="3"/><rect x="25" y="4" width="6" height="24" rx="3"/><rect x="33" y="9" width="6" height="21" rx="3" transform="rotate(14 36 30)"/><rect x="9" y="22" width="30" height="22" rx="9"/></svg>`,
  apple: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M24 14c-8-6-19-1-18 12 1 12 9 18 13 18 2 0 3-1 5-1s3 1 5 1c4 0 12-6 13-18 1-13-10-18-18-12z"/><path d="M24 14q1-7 6-9" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>`,
  pear: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M24 6c-5 0-6 6-7 10-5 3-9 8-9 16 0 8 7 13 16 13s16-5 16-13c0-8-4-13-9-16-1-4-2-10-7-10z"/></svg>`,
  berry: `<svg viewBox="0 0 48 48" fill="currentColor"><circle cx="16" cy="31" r="10"/><circle cx="32" cy="31" r="10"/><circle cx="24" cy="16" r="10"/></svg>`,
  tap: `<svg viewBox="0 0 48 48" fill="currentColor"><rect x="19" y="4" width="10" height="26" rx="5"/><path d="M12 26c0-3 3-5 6-4l2 1h14c4 0 6 3 6 6v6c0 7-5 11-12 11h-4c-5 0-8-2-10-6z"/></svg>`,
  dash: `<svg viewBox="0 0 48 48"><path d="M14 24h20" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>`,
  play: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M15 8l26 16-26 16z"/></svg>`,
  home: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M24 6L4 24h6v18h11V31h6v11h11V24h6z"/></svg>`,
  book: `<svg viewBox="0 0 48 48" fill="currentColor"><path d="M6 9c7-2 13-1 17 3v29c-4-4-10-5-17-3zM42 9c-7-2-13-1-17 3v29c4-4 10-5 17-3z"/></svg>`,
  dumbbell: `<svg viewBox="0 0 48 48" fill="currentColor"><rect x="4" y="16" width="8" height="16" rx="3"/><rect x="36" y="16" width="8" height="16" rx="3"/><rect x="11" y="12" width="7" height="24" rx="3"/><rect x="30" y="12" width="7" height="24" rx="3"/><rect x="17" y="21" width="14" height="6" rx="2"/></svg>`,
  back: `<svg viewBox="0 0 48 48"><path d="M30 8L14 24l16 16" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  retry: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M38 24a14 14 0 1 1-4-10"/><path d="M36 6v9h-9" stroke-linejoin="round"/></svg>`,
};

// Small picture for each game (film strip, practice list).
export const THUMB = {
  photo: () => friend(0, 'smile'),
  rope: () => dog('happy'),
  bubble: () => bubble(),
  rps: () => hand(0),
  fruit: () => fruit(0),
  clock: () => svg('0 0 200 220', stopwatch().replace(/<\/?svg[^>]*>/g, '') + `<path d="M100 124V70M100 124l34 20" stroke="${O}" stroke-width="10" stroke-linecap="round"/>`),
  dig: () => bone(),
};

// ── Stage pieces (backdrops, effects) ──────────────────────
// Spiky burst outline (n points) centred in a 100×100 box.
export function spiky(n = 12, r1 = 48, r2 = 32, cx = 50, cy = 50) {
  let d = '';
  for (let k = 0; k < n * 2; k++) {
    const a = (k / (n * 2)) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? r2 : r1;
    d += (k ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1);
  }
  return d + 'z';
}
export const starburst = (fill = '#ffe14a', stroke = '#ff8a00', n = 14, cls = 'sburst') =>
  svg('0 0 100 100', `<path d="${spiky(n, 48, 33)}" fill="${fill}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/><path d="${spiky(n, 36, 25)}" fill="#fff" opacity=".55"/>`, cls);

export const HEART = `<svg viewBox="0 0 24 22" class="heart" aria-hidden="true"><path d="M12 20.5C5.2 15.2 1.3 11.6 1.3 7.2 1.3 4 3.8 1.5 6.9 1.5c2 0 3.8 1 5.1 2.8 1.3-1.8 3.1-2.8 5.1-2.8 3.1 0 5.6 2.5 5.6 5.7 0 4.4-3.9 8-10.7 13.3z"/><path d="M5 7q.6-2.6 3.2-3" class="hl"/></svg>`;
export const CHECK = `<svg viewBox="0 0 24 24" class="glyph" aria-hidden="true"><path d="M4 12.5l5 5L20 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const CROSS = `<svg viewBox="0 0 24 24" class="glyph" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>`;
// Big O / X marks (rock paper order).
export const markOk = () => svg('0 0 100 100', `<circle cx="50" cy="50" r="34" fill="none" stroke="${O}" stroke-width="24"/><circle cx="50" cy="50" r="34" fill="none" stroke="#36e06a" stroke-width="14"/><path d="M30 34a26 26 0 0 1 20-10" fill="none" stroke="#c8ffd6" stroke-width="5" stroke-linecap="round"/>`, 'mk');
export const markNo = () => svg('0 0 100 100', `<path d="M22 22l56 56M78 22L22 78" stroke="${O}" stroke-width="28" stroke-linecap="round"/><path d="M22 22l56 56M78 22L22 78" stroke="#ff3a4e" stroke-width="16" stroke-linecap="round"/><path d="M26 24l10 10" stroke="#ffc2c8" stroke-width="5" stroke-linecap="round"/>`, 'mk');

// Spotlight head hanging from the truss.
export const lamp = (c = '#fff3c4') => svg('0 0 40 46', `
  <rect x="15" y="0" width="10" height="9" rx="2" fill="#5a5f6b" stroke="#121318" stroke-width="2"/>
  <path d="M7 8h26l4 24H3z" fill="#3a3e4a" stroke="#121318" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M10 11h8l-2 18H7z" fill="#5d6372"/>
  <ellipse cx="20" cy="33" rx="17" ry="7" fill="${c}" stroke="#121318" stroke-width="2"/>
  <ellipse cx="20" cy="33" rx="10" ry="3.6" fill="#fff"/>`, 'lampsvg');

// Audience seen from behind (no faces): hair, shirts, raised arms with cameras (flashing) or light sticks.
// Two rows; the back row is darker. kind: stick, cam, mix.
function prand(seed) { let x = seed; return () => ((x = (x * 16807) % 2147483647) / 2147483647); }
export function crowd(kind = 'stick', seed = 11, fit = 'meet') {
  const r = prand(seed);
  const STICK = ['#ff4f9a', '#48f0ff', '#ffe14a', '#7dff8e', '#b48cff'];
  const HAIR = [['#3b2414', '#24160c'], ['#6b3a1c', '#3f220f'], ['#1d1a24', '#121018'], ['#c98a3a', '#7a5224'], ['#8a3a5a', '#52223a'], ['#4a4f6a', '#2c3042']];
  const SHIRT = [['#e0507a', '#7a2a48'], ['#4f8ae0', '#2a4a7a'], ['#f0b03a', '#7a5a22'], ['#5ec08a', '#2e6a4a'], ['#9a6ae0', '#4e3a7a'], ['#e8e4f0', '#6e6a80']];
  let rows = { b: '', f: '' }, fx = '';
  const person = (x, y, s, row) => {
    const k = row === 'b' ? 1 : 0;
    const hair = HAIR[Math.floor(r() * HAIR.length)][k], shirt = SHIRT[Math.floor(r() * SHIRT.length)][k];
    const skin = k ? '#8a5a48' : '#e8b08a';
    let h = `<rect x="${(x - s * 1.55).toFixed(1)}" y="${(y + s * 0.8).toFixed(1)}" width="${(s * 3.1).toFixed(1)}" height="70" rx="${(s * 1.1).toFixed(1)}" fill="${shirt}"/>`
      + `<circle cx="${(x - s * 0.92).toFixed(1)}" cy="${(y + s * 0.15).toFixed(1)}" r="${(s * 0.28).toFixed(1)}" fill="${skin}"/><circle cx="${(x + s * 0.92).toFixed(1)}" cy="${(y + s * 0.15).toFixed(1)}" r="${(s * 0.28).toFixed(1)}" fill="${skin}"/>`
      + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(1)}" fill="${hair}"/>`
      + `<path d="M${(x - s * 0.7).toFixed(1)} ${(y - s * 0.62).toFixed(1)}a${s.toFixed(1)} ${s.toFixed(1)} 0 0 1 ${(s * 1.4).toFixed(1)} 0" fill="none" stroke="#fff" stroke-opacity="${k ? 0.22 : 0.38}" stroke-width="${(s * 0.22).toFixed(1)}" stroke-linecap="round"/>`;
    if (r() < (k ? 0.34 : 0.46)) {
      const side = r() < 0.5 ? -1 : 1, hx = x + side * s * 1.5, hy = y - s * (1.5 + r() * 0.9);
      h += `<path d="M${(x + side * s * 1.1).toFixed(1)} ${(y + s * 1.3).toFixed(1)}L${hx.toFixed(1)} ${hy.toFixed(1)}" stroke="${shirt}" stroke-width="${(s * 0.8).toFixed(1)}" stroke-linecap="round"/><circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="${(s * 0.36).toFixed(1)}" fill="${skin}"/>`;
      const delay = (-r() * 4).toFixed(2);
      const useCam = kind === 'cam' || (kind === 'mix' && r() < 0.45);
      if (useCam) {
        const cw = s * 1.35, ch = s * 0.9, cy = hy - s * 0.95;
        h += `<rect x="${(hx - cw / 2).toFixed(1)}" y="${cy.toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="1.5" fill="#4a4f5e" stroke="#15161c" stroke-width="1"/><circle cx="${hx.toFixed(1)}" cy="${(cy + ch / 2).toFixed(1)}" r="${(s * 0.3).toFixed(1)}" fill="#15161c" stroke="#9aa0b0" stroke-width=".8"/><rect x="${(hx - cw / 2 + 1).toFixed(1)}" y="${(cy - s * 0.3).toFixed(1)}" width="${(s * 0.5).toFixed(1)}" height="${(s * 0.3).toFixed(1)}" fill="#2a2d36"/>`;
        fx += `<g class="fl" style="animation-delay:${delay}s;animation-duration:${(2.4 + r() * 2.8).toFixed(2)}s"><circle cx="${(hx - cw / 2 + 1.2).toFixed(1)}" cy="${(cy - s * 0.3).toFixed(1)}" r="${(s * 1.2).toFixed(1)}" fill="#fff" opacity=".35"/><path d="${spiky(8, s * 1.5, s * 0.32, hx - cw / 2 + 1.2, cy - s * 0.3)}" fill="#fff"/></g>`;
      } else {
        const c = STICK[Math.floor(r() * STICK.length)];
        fx += `<g class="stk" style="animation-delay:${delay}s;animation-duration:${(0.9 + r() * 0.8).toFixed(2)}s;transform-origin:${hx.toFixed(1)}px ${hy.toFixed(1)}px"><path d="M${hx.toFixed(1)} ${hy.toFixed(1)}v${(-s * 2).toFixed(1)}" stroke="${c}" stroke-width="${(s * 1).toFixed(1)}" stroke-linecap="round" opacity=".35"/><path d="M${hx.toFixed(1)} ${hy.toFixed(1)}v${(-s * 2).toFixed(1)}" stroke="${c}" stroke-width="${(s * 0.42).toFixed(1)}" stroke-linecap="round"/><path d="M${hx.toFixed(1)} ${(hy - s * 0.3).toFixed(1)}v${(-s * 1.4).toFixed(1)}" stroke="#fff" stroke-width="${(s * 0.15).toFixed(1)}" stroke-linecap="round"/></g>`;
      }
    }
    rows[row] += h;
  };
  for (let x = 4 + r() * 8; x < 400; x += 20 + r() * 8) person(x, 66 + r() * 7, 9 + r() * 2.5, 'b');
  for (let x = 10 + r() * 10; x < 400; x += 29 + r() * 10) person(x, 88 + r() * 6, 13 + r() * 3, 'f');
  return `<svg class="crowdsvg" viewBox="0 0 400 112" preserveAspectRatio="xMidYMax ${fit}" aria-hidden="true">${rows.b}${rows.f}<g class="fxs">${fx}</g></svg>`;
}

// Perspective runway: a lit floor narrowing into the stage, bulb rows along both edges.
export function runway() {
  let bulbs = '';
  for (let k = 0; k <= 8; k++) {
    const t = k / 8, y = 6 + t * 94, half = 34 + t * 116, rr = 1.6 + t * 3.2;
    bulbs += `<circle cx="${(200 - half - 4 - t * 8).toFixed(1)}" cy="${y.toFixed(1)}" r="${(rr * 2.2).toFixed(1)}" fill="#fff3c4" opacity=".28"/><circle cx="${(200 - half - 4 - t * 8).toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="#fffbe6"/>`
      + `<circle cx="${(200 + half + 4 + t * 8).toFixed(1)}" cy="${y.toFixed(1)}" r="${(rr * 2.2).toFixed(1)}" fill="#fff3c4" opacity=".28"/><circle cx="${(200 + half + 4 + t * 8).toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="#fffbe6"/>`;
  }
  return `<svg class="runwaysvg" viewBox="0 0 400 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M160 4h80l170 96H-10z" fill="#24123c"/>
    <path d="M166 4h68l150 96H16z" fill="url(#rw)"/>
    <path d="M200 4v96" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>
    <path d="M166 4L16 100M234 4l150 96" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>${bulbs}</svg>`;
}

// Sparkle field (twinkling 4-point stars) for a backdrop: n stars at seeded spots, percentages.
export function sparkles(n = 10, seed = 3, area = [0, 0, 100, 60]) {
  const r = prand(seed);
  let h = '';
  for (let k = 0; k < n; k++) {
    const x = area[0] + r() * (area[2] - area[0]), y = area[1] + r() * (area[3] - area[1]), s = 8 + r() * 12;
    h += `<i class="tw" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${s.toFixed(0)}px;animation-delay:${(-r() * 3).toFixed(2)}s;animation-duration:${(1.6 + r() * 2.2).toFixed(2)}s">${svg('0 0 20 20', sparkle(10, 10, 10, '#fff'))}</i>`;
  }
  return h;
}

// Big dog paw with toe beans (bubble clap, climbing, digging).
export const pawArt = (fur = '#e0a868', pad = '#ff9fb0') => svg('0 0 64 60', `
  <path d="M10 30C6 14 18 4 32 4s26 10 22 26c-2 14-10 26-22 26S12 44 10 30z" fill="${fur}" stroke="${O}" stroke-width="3.4"/>
  <ellipse cx="32" cy="38" rx="11" ry="9" fill="${pad}"/>
  <ellipse cx="17" cy="24" rx="5" ry="6" fill="${pad}"/><ellipse cx="27" cy="16" rx="5" ry="6" fill="${pad}"/>
  <ellipse cx="38" cy="16" rx="5" ry="6" fill="${pad}"/><ellipse cx="47" cy="24" rx="5" ry="6" fill="${pad}"/>
  <path d="M16 12q6-6 14-6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>`, 'pawsvg');

// Papadog's body in a red tank top (rope climber), legs wrapped round the rope.
export const dogClimber = () => svg('0 0 100 150', `
  <path d="M30 128q-14 6-10 18l16-4M70 128q14 6 10 18l-16-4" fill="#e0a868" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M26 132c0-32 8-50 24-50s24 18 24 50z" fill="#ff3340" stroke="${O}" stroke-width="3"/>
  <path d="M38 86q12 10 24 0" fill="#e0a868" stroke="${O}" stroke-width="2.6"/>
  <circle cx="50" cy="110" r="10" fill="#fff" stroke="${O}" stroke-width="2.6"/><path d="M47 105h5a3 3 0 0 1 0 6h-5v-6zM47 111v5" fill="none" stroke="#ff3340" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M30 96q4-6 8-8" fill="none" stroke="#ffb0b6" stroke-width="3" stroke-linecap="round"/>
  ${dogHead('happy')}`, 'climbsvg');

// Papadog holding a little stopwatch (inner clock).
export const dogWatch = () => svg('0 0 100 150', `
  <path d="M26 148c0-32 8-50 24-50s24 18 24 50z" fill="#3d8bff" stroke="${O}" stroke-width="3"/>
  <path d="M40 100l10 10 10-10" fill="none" stroke="#fff" stroke-width="3"/>
  <circle cx="74" cy="110" r="13" fill="#fff" stroke="${O}" stroke-width="3"/><rect x="70" y="92" width="8" height="6" rx="2" fill="#ff3340" stroke="${O}" stroke-width="2"/>
  <path d="M74 110v-7M74 110l5 3" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>
  <ellipse cx="62" cy="118" rx="8" ry="7" fill="#e0a868" stroke="${O}" stroke-width="2.8"/>
  <g transform="translate(0 6)">${dogHead('happy')}</g>`, 'watchdog');

// Goal flag on a pole (rope climb).
export const flagArt = () => svg('0 0 80 60', `
  <rect x="2" y="2" width="5" height="58" rx="2" fill="#e4e7ec" stroke="${O}" stroke-width="2.4"/>
  <path d="M7 5h58l-10 13 10 13H7z" fill="#ffd21a" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M7 5h10v8H7zM27 5h10v8H27zM17 13h10v8H17zM37 13h10v8H37zM7 21h10v8H7zM27 21h10v8H27z" fill="${O}" opacity=".85"/>`, 'flagsvg');

// Tree canopy with fruit (fruit catch top band).
export function canopy() {
  const r = prand(5);
  let leaves = '', fr = '';
  for (let x = -10; x < 420; x += 26 + r() * 10) {
    const y = 18 + r() * 22, s = 26 + r() * 14;
    leaves += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(0)}"/>`;
  }
  const FC = ['#ff3b4a', '#5fe36f', '#3a7bff'];
  for (let k = 0; k < 11; k++) {
    const x = 18 + k * 37 + r() * 10, y = 28 + r() * 18;
    fr += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="6.5" fill="${FC[k % 3]}" stroke="${O}" stroke-width="2.2"/><circle cx="${(x - 2).toFixed(0)}" cy="${(y - 2).toFixed(0)}" r="1.8" fill="#fff" opacity=".8"/>`;
  }
  return `<svg class="canopysvg" viewBox="0 0 400 70" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <g fill="#0f5a2a" stroke="${O}" stroke-width="3">${leaves}</g>
    <g fill="#1f8a3c" transform="translate(0 -6)">${leaves}</g>
    <g fill="#38b552" opacity=".55" transform="translate(-4 -10) scale(1 .9)">${leaves}</g>${fr}</svg>`;
}

// Puffy cloud (inner clock: hides the digits).
export const cloudArt = () => svg('0 0 160 80', `
  <path d="M30 70c-16 0-26-10-24-22 2-11 12-17 22-15 2-14 14-24 28-22 7-12 24-16 36-8 10-8 28-6 34 8 14-2 28 8 28 22 0 15-12 26-26 26H34z" fill="#fff" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M22 58q-8-6-4-14M58 30q6-10 18-10" fill="none" stroke="#dfe9ff" stroke-width="5" stroke-linecap="round"/>
  <text x="80" y="60" text-anchor="middle" class="qq">? ? ?</text>`, 'cloudsvg');

// Soil pebbles and roots (dig).
export const rock = (c = '#8a7a6a') => svg('0 0 40 30', `<path d="M4 20c0-9 8-16 18-16s14 6 14 12-6 12-16 12S4 27 4 20z" fill="${c}" stroke="${O}" stroke-width="2.4"/><path d="M12 12q4-4 9-4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".45"/>`);
export const coin = () => svg('0 0 40 40', `<circle cx="20" cy="20" r="16" fill="#ffd21a" stroke="${O}" stroke-width="2.8"/><circle cx="20" cy="20" r="10" fill="none" stroke="#e8a400" stroke-width="2.6"/><path d="M12 12q4-5 10-5" fill="none" stroke="#fff6b0" stroke-width="3" stroke-linecap="round"/>`);

// ── 7-segment LCD (HUD timer) ───────────────────────────────
// Every digit cell draws all seven segments; unlit ones stay faint like a real LCD ("8" ghosting).
const SEGP = {
  a: '2.4,1.7 3.9,.2 8.1,.2 9.6,1.7 8.1,3.2 3.9,3.2', g: '2.4,11 3.9,9.5 8.1,9.5 9.6,11 8.1,12.5 3.9,12.5', d: '2.4,20.3 3.9,18.8 8.1,18.8 9.6,20.3 8.1,21.8 3.9,21.8',
  f: '1.7,2.4 3.2,3.9 3.2,9.1 1.7,10.6 .2,9.1 .2,3.9', b: '10.3,2.4 11.8,3.9 11.8,9.1 10.3,10.6 8.8,9.1 8.8,3.9',
  e: '1.7,11.4 3.2,12.9 3.2,18.1 1.7,19.6 .2,18.1 .2,12.9', c: '10.3,11.4 11.8,12.9 11.8,18.1 10.3,19.6 8.8,18.1 8.8,12.9',
};
export const SEG_ON = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '', P: 'abefg', R: 'eg', A: 'abcefg', C: 'adef', E: 'adefg', S: 'acdfg', T: 'defg', s: 'acdfg' };
const ADV = { d: 13.8, '.': 4.8, '/': 8.4, s: 9.2 };
export const segKind = (ch) => (ch === '.' ? '.' : ch === '/' ? '/' : ch === 's' ? 's' : 'd');
// Markup for a shape (string of kinds); digit cells carry data-i so their segments can be relit in place.
export function segFrame(shape) {
  let x = 1.5, h = '';
  [...shape].forEach((k, i) => {
    if (k === 'd' || k === 's') {
      const tr = k === 's' ? `translate(${x} 8.4) scale(.62)` : `translate(${x} 0)`;
      h += `<g data-i="${i}" transform="${tr}">${Object.entries(SEGP).map(([n, p]) => `<polygon data-s="${n}" class="of" points="${p}"/>`).join('')}</g>`;
    } else if (k === '.') h += `<circle cx="${x + 1.6}" cy="20.4" r="1.5" class="on"/>`;
    else h += `<polygon points="${x + 6.4},1 ${x + 8},1 ${x + 1.6},21 ${x},21" class="on"/>`;
    x += ADV[k];
  });
  return `<svg class="seg" viewBox="0 0 ${(x + 1).toFixed(1)} 22" aria-hidden="true"><g transform="skewX(-7) translate(1.6 0)">${h}</g></svg>`;
}
