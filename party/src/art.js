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

// Papadog behind a camera (group photo).
export const dogCamera = () => svg('0 0 120 110', `
  <g transform="translate(10 0) scale(.85)">${dogHead('focus')}</g>
  <rect x="22" y="62" width="76" height="40" rx="9" fill="#3b3f4a" stroke="${O}" stroke-width="3"/>
  <rect x="34" y="55" width="24" height="10" rx="3" fill="#565b68" stroke="${O}" stroke-width="2.6"/>
  <circle cx="64" cy="82" r="15" fill="#1d2030" stroke="${O}" stroke-width="3"/>
  <circle cx="64" cy="82" r="9" fill="#5d7cff"/><circle cx="60" cy="78" r="3.2" fill="#fff" opacity=".85"/>
  <rect x="84" y="67" width="9" height="6" rx="2" fill="#ffd23f"/>
  <ellipse cx="20" cy="88" rx="9" ry="8" fill="#e0a868" stroke="${O}" stroke-width="3"/>
  <ellipse cx="100" cy="88" rx="9" ry="8" fill="#e0a868" stroke="${O}" stroke-width="3"/>`, 'cam');

// ── Friends (cat, rabbit, bear) ───────────────────────────
const FRIENDS = [
  { name: '고양이', fur: '#ffb860', inner: '#fff1dc', ears: (c) => `<path d="M22 30l4-24 18 14zM78 30l-4-24-18 14z" fill="${c}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><path d="M27 24l2-10 8 7zM73 24l-2-10-8 7z" fill="#ff9fb8"/>` },
  { name: '토끼', fur: '#ffffff', inner: '#fff', ears: (c) => `<rect x="28" y="-14" width="15" height="42" rx="7.5" fill="${c}" stroke="${O}" stroke-width="3" transform="rotate(-8 35 20)"/><rect x="57" y="-14" width="15" height="42" rx="7.5" fill="${c}" stroke="${O}" stroke-width="3" transform="rotate(8 65 20)"/><rect x="32" y="-8" width="7" height="30" rx="3.5" fill="#ffb3c8" transform="rotate(-8 35 20)"/><rect x="61" y="-8" width="7" height="30" rx="3.5" fill="#ffb3c8" transform="rotate(8 65 20)"/>` },
  { name: '곰', fur: '#a8683c', inner: '#e8c29a', ears: (c) => `<circle cx="24" cy="24" r="11" fill="${c}" stroke="${O}" stroke-width="3"/><circle cx="76" cy="24" r="11" fill="${c}" stroke="${O}" stroke-width="3"/><circle cx="24" cy="24" r="5" fill="#e8c29a"/><circle cx="76" cy="24" r="5" fill="#e8c29a"/>` },
];
export const friendName = (i) => FRIENDS[i].name;

// Poses: smile, turn, blink, yawn, look, tongue, doze.
export function friend(i, pose) {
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
  return svg('0 -16 100 116', `${f.ears(f.fur)}
    <ellipse cx="50" cy="54" rx="31" ry="28" fill="${f.fur}" stroke="${O}" stroke-width="3"/>
    <ellipse cx="50" cy="64" rx="15" ry="10" fill="${f.inner}"/>
    ${eyes}${pose === 'smile' || pose === 'turn' ? blush(29, 60) + blush(71, 60) : ''}
    <ellipse cx="50" cy="58" rx="4" ry="3" fill="${O}"/>${mouth}${extra}`, `friend pose-${pose}`);
}

// ── Effects ────────────────────────────────────────────────
export const sparkle = (x, y, r, c = '#fff') => `<path d="M${x} ${y - r}q${r * 0.18} ${r * 0.82} ${r} ${r}q${-r * 0.82} ${r * 0.18} ${-r} ${r}q${-r * 0.18} ${-r * 0.82} ${-r} ${-r}q${r * 0.82} ${-r * 0.18} ${r} ${-r}z" fill="${c}"/>`;
export const star = (c = '#ffe14a') => svg('0 0 40 40', `<path d="M20 2l5 12 13 1-10 8 3 13-11-7-11 7 3-13L2 15l13-1z" fill="${c}" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>`);

// ── Props ──────────────────────────────────────────────────
export const bubble = () => svg('0 0 60 60', `
  <defs><radialGradient id="bb" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset=".45" stop-color="#9fe9ff" stop-opacity=".35"/><stop offset=".8" stop-color="#d79bff" stop-opacity=".45"/><stop offset="1" stop-color="#ff8fd2" stop-opacity=".7"/></radialGradient></defs>
  <circle cx="30" cy="30" r="26" fill="url(#bb)" stroke="#fff" stroke-width="2.4"/>
  <path d="M15 22q4-9 13-11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="40" cy="42" r="3" fill="#fff" opacity=".8"/>`, 'bub');
export const bee = () => svg('0 0 64 56', `
  <ellipse cx="24" cy="14" rx="12" ry="9" fill="#e8f7ff" stroke="${O}" stroke-width="2.4" opacity=".95" class="wing"/>
  <ellipse cx="40" cy="12" rx="12" ry="9" fill="#e8f7ff" stroke="${O}" stroke-width="2.4" opacity=".95" class="wing"/>
  <ellipse cx="32" cy="34" rx="22" ry="16" fill="#ffd21a" stroke="${O}" stroke-width="3"/>
  <path d="M24 19v30M34 18v32M44 21v26" stroke="${O}" stroke-width="5"/>
  <path d="M54 34l8 3-8 3" fill="${O}"/>${eye(18, 31, 5)}<path d="M16 41q4 3 8 0" fill="none" stroke="${O}" stroke-width="2.2" stroke-linecap="round"/>`, 'bee');

export const FRUIT_COLORS = ['#ff3b4a', '#38d158', '#3a7bff'];
export const fruit = (lane) => [
  svg('0 0 60 60', `<path d="M30 16c-10-7-25-2-24 15 1 16 12 25 18 25 3 0 4-2 6-2s3 2 6 2c6 0 17-9 18-25 1-17-14-22-24-15z" fill="#ff3b4a" stroke="${O}" stroke-width="3"/><path d="M30 16q2-10 8-12" fill="none" stroke="#6b3a1c" stroke-width="3.4" stroke-linecap="round"/><path d="M33 9q9-6 14 1-8 5-14-1z" fill="#3fcf5b" stroke="${O}" stroke-width="2"/><path d="M14 26q3-7 9-8" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>`, 'fruit'),
  svg('0 0 60 60', `<path d="M30 8c-6 0-8 7-9 13-6 4-12 10-12 20 0 11 9 17 21 17s21-6 21-17c0-10-6-16-12-20-1-6-3-13-9-13z" fill="#5fe36f" stroke="${O}" stroke-width="3"/><path d="M30 8q1-5 5-6" fill="none" stroke="#6b3a1c" stroke-width="3.4" stroke-linecap="round"/><path d="M17 36q1-8 7-11" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>`, 'fruit'),
  svg('0 0 60 60', `<circle cx="20" cy="38" r="12" fill="#3a7bff" stroke="${O}" stroke-width="3"/><circle cx="40" cy="38" r="12" fill="#2f66e0" stroke="${O}" stroke-width="3"/><circle cx="30" cy="22" r="12" fill="#4b8dff" stroke="${O}" stroke-width="3"/><path d="M26 18l4 3 4-3" fill="none" stroke="${O}" stroke-width="2"/><circle cx="16" cy="34" r="3" fill="#fff" opacity=".8"/><circle cx="26" cy="18" r="3" fill="#fff" opacity=".8"/>`, 'fruit'),
][lane];

export const basket = () => svg('0 0 90 54', `<path d="M8 14h74l-9 36H17z" fill="#d9883a" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><path d="M12 26h66M15 38h60M30 14l-3 36M45 14v36M60 14l3 36" stroke="#a85f22" stroke-width="2.6"/><rect x="4" y="8" width="82" height="10" rx="5" fill="#f2a84e" stroke="${O}" stroke-width="3"/>`, 'basket');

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
export const raccoon = () => svg('0 0 100 100', `
  <path d="M18 30l6-22 16 16zM82 30l-6-22-16 16z" fill="#6e6a78" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
  <ellipse cx="50" cy="52" rx="34" ry="30" fill="#9a96a6" stroke="${O}" stroke-width="3"/>
  <path d="M16 50q16-14 34-2 18-12 34 2-8 14-34 6-26 8-34-6z" fill="#3a3646"/>
  ${eye(36, 50, 6)}${eye(64, 50, 6)}
  <ellipse cx="50" cy="66" rx="14" ry="10" fill="#fff"/><ellipse cx="50" cy="61" rx="5" ry="3.6" fill="${O}"/>
  <path d="M44 69q6 4 12 0" fill="none" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>`, 'raccoon');
export const tongueOut = `<path d="M46 70v8a4 4 0 0 0 8 0v-8" fill="#ff6b8a" stroke="${O}" stroke-width="2.4"/>`;

export const bone = () => svg('0 0 60 30', `<path d="M14 9a6 6 0 1 1 3-6 6 6 0 1 1 9 4h8a6 6 0 1 1 9-4 6 6 0 1 1 3 6 6 6 0 1 1-3 6 6 6 0 1 1-9 4h-8a6 6 0 1 1-9 4 6 6 0 1 1-3-6z" fill="#fff6e0" stroke="${O}" stroke-width="2.6" transform="translate(0 4)"/>`);
export const toy = () => svg('0 0 40 40', `<circle cx="20" cy="20" r="15" fill="#ff5fa2" stroke="${O}" stroke-width="2.6"/><path d="M6 16q14 8 28 0" fill="none" stroke="#ffe14a" stroke-width="4"/>`);
export const gem = () => svg('0 0 40 40', `<path d="M8 14l6-8h12l6 8-12 20z" fill="#5fd3ff" stroke="${O}" stroke-width="2.6" stroke-linejoin="round"/><path d="M8 14h24M14 6l6 28 6-28" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/>`);

export const bell = () => svg('0 0 60 60', `<path d="M30 6a4 4 0 0 1 4 4v2c9 2 14 10 14 20v10l5 6H7l5-6V32c0-10 5-18 14-20v-2a4 4 0 0 1 4-4z" fill="#ffd21a" stroke="${O}" stroke-width="3.5" stroke-linejoin="round"/><path d="M19 30c0-6 3-10 7-12" fill="none" stroke="#fff6b0" stroke-width="3.5" stroke-linecap="round"/><circle cx="30" cy="52" r="5" fill="#e8a400" stroke="${O}" stroke-width="3.5"/>`, 'bellsvg');
export const stopwatch = () => svg('0 0 200 220', `
  <rect x="84" y="2" width="32" height="20" rx="6" fill="#ffd23f" stroke="${O}" stroke-width="4"/>
  <rect x="94" y="18" width="12" height="14" fill="#c9cbd6" stroke="${O}" stroke-width="3.4"/>
  <path d="M152 40l14-14 12 12-14 14z" fill="#c9cbd6" stroke="${O}" stroke-width="3.4"/>
  <circle cx="100" cy="124" r="92" fill="#ffffff" stroke="${O}" stroke-width="6"/>
  <circle cx="100" cy="124" r="80" fill="#fff6dc" stroke="#ffd23f" stroke-width="8"/>`, 'watch');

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
