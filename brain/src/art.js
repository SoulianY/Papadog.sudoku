// Vector illustrations drawn in code (100×100 view box): things and animals for the minigames,
// and faces built from features for the face-memory game. Everything renders to SVG strings.
const O = '#2a1d48'; // outline
const line = `stroke="${O}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const shine = (x, y, rx, ry, rot = -25) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".55" transform="rotate(${rot} ${x} ${y})"/>`;
const eye = (x, y, r = 4.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${O}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.38}" fill="#fff"/>`;
const blush = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="3.5" fill="#ff7aa8" opacity=".55"/>`;

const DRAW = {
  apple: `<path d="M50 32C38 20 13 26 14 52c1 26 20 40 36 34 16 6 35-8 36-34 1-26-24-32-36-20z" fill="#ec4a32" ${line}/>
    <path d="M73 40c8 14 4 32-10 40" fill="none" stroke="#b52f22" stroke-width="5" stroke-linecap="round" opacity=".6"/>
    <path d="M50 32c1-9 4-16 8-21" fill="none" stroke="#6e4528" stroke-width="5" stroke-linecap="round"/>
    <path d="M55 22c6-12 20-14 27-9-5 10-17 14-27 9z" fill="#58c561" ${line}/>${shine(31, 46, 6, 11)}`,
  banana: `<path d="M20 24c-4 34 18 58 58 56 8 0 10-6 6-9-30 0-48-18-52-46-1-6-10-8-12-1z" fill="#ffd23f" ${line}/>
    <path d="M30 34c4 20 18 34 40 38" fill="none" stroke="#e0a91a" stroke-width="4" stroke-linecap="round"/>
    <path d="M20 24l-2-8 9 1z" fill="#6e4528" ${line}/>`,
  cherry: `<path d="M34 64C38 42 48 26 60 14M66 66C64 44 62 28 60 14" fill="none" stroke="#3f8a3a" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M60 14c8-8 22-6 26 0-8 8-20 8-26 0z" fill="#58c561" ${line}/>
    <circle cx="33" cy="70" r="17" fill="#e8384a" ${line}/><circle cx="67" cy="72" r="17" fill="#e8384a" ${line}/>
    ${shine(27, 64, 4, 6)}${shine(61, 66, 4, 6)}`,
  grape: `<path d="M50 22c0-6 2-10 6-14" fill="none" stroke="#6e4528" stroke-width="5" stroke-linecap="round"/>
    <path d="M54 18c8-10 22-8 26-2-8 8-18 8-26 2z" fill="#58c561" ${line}/>
    ${[[36, 34], [52, 32], [68, 36], [44, 48], [60, 48], [36, 62], [52, 62], [44, 76], [60, 74]].map(([x, y]) =>
      `<circle cx="${x}" cy="${y}" r="10" fill="#9b4fd6" ${line}/><circle cx="${x - 3}" cy="${y - 3}" r="3" fill="#fff" opacity=".5"/>`).join('')}`,
  star: `<path d="M50 10l11 25 27 3-20 18 6 27-24-14-24 14 6-27-20-18 27-3z" fill="#ffd23f" ${line}/>
    <path d="M50 22l7 16 17 2" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>
    ${eye(42, 50, 3.5)}${eye(58, 50, 3.5)}<path d="M45 60q5 5 10 0" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`,
  bell: `<circle cx="50" cy="14" r="6" fill="#ffd23f" ${line}/>
    <path d="M50 18c-20 0-25 18-25 34l-7 16h64l-7-16c0-16-5-34-25-34z" fill="#ffd23f" ${line}/>
    <path d="M16 68h68v8H16z" fill="#f2a516" ${line}/><circle cx="50" cy="84" r="7" fill="#f2a516" ${line}/>${shine(38, 38, 4, 12, 15)}`,
  heart: `<path d="M50 86C20 66 10 48 16 32c6-15 26-17 34-3 8-14 28-12 34 3 6 16-4 34-34 54z" fill="#f2445c" ${line}/>${shine(30, 36, 5, 9, -35)}`,
  fish: `<path d="M74 50l20-18v36z" fill="#3b9be0" ${line}/>
    <ellipse cx="44" cy="50" rx="34" ry="22" fill="#56b8f0" ${line}/>
    <path d="M44 28c6 8 6 36 0 44" fill="none" stroke="#3b9be0" stroke-width="4" stroke-linecap="round"/>
    <path d="M40 30l8-12 10 12z" fill="#3b9be0" ${line}/>${eye(26, 46, 5)}<path d="M12 56q5 3 9 0" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`,
  rabbit: `<ellipse cx="37" cy="26" rx="9" ry="22" fill="#fbf7ee" ${line}/><ellipse cx="63" cy="26" rx="9" ry="22" fill="#fbf7ee" ${line}/>
    <ellipse cx="37" cy="27" rx="4" ry="14" fill="#ffb3cc"/><ellipse cx="63" cy="27" rx="4" ry="14" fill="#ffb3cc"/>
    <ellipse cx="50" cy="64" rx="30" ry="26" fill="#fbf7ee" ${line}/>${eye(39, 60)}${eye(61, 60)}${blush(31, 70)}${blush(69, 70)}
    <path d="M47 68h6l-3 3z" fill="#ff7aa8" stroke="#ff7aa8" stroke-width="2" stroke-linejoin="round"/><path d="M44 75q6 4 12 0" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`,
  bear: `<circle cx="24" cy="30" r="12" fill="#a8744a" ${line}/><circle cx="76" cy="30" r="12" fill="#a8744a" ${line}/>
    <circle cx="24" cy="30" r="5" fill="#e8c39a"/><circle cx="76" cy="30" r="5" fill="#e8c39a"/>
    <circle cx="50" cy="56" r="32" fill="#a8744a" ${line}/><ellipse cx="50" cy="68" rx="15" ry="11" fill="#e8c39a" ${line}/>
    <ellipse cx="50" cy="63" rx="5" ry="3.5" fill="${O}"/><path d="M45 72q5 4 10 0" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>${eye(37, 50)}${eye(63, 50)}`,
  frog: `<circle cx="31" cy="34" r="13" fill="#58c561" ${line}/><circle cx="69" cy="34" r="13" fill="#58c561" ${line}/>
    <ellipse cx="50" cy="62" rx="38" ry="26" fill="#58c561" ${line}/>
    <circle cx="31" cy="34" r="8" fill="#fff"/><circle cx="69" cy="34" r="8" fill="#fff"/>${eye(32, 35, 4.5)}${eye(70, 35, 4.5)}
    <path d="M34 66q16 12 32 0" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round"/>${blush(24, 62)}${blush(76, 62)}`,
  chick: `<path d="M50 26c-4-8 0-14 6-16-1 6 2 10 6 12" fill="#ffd23f" ${line}/>
    <circle cx="50" cy="56" r="32" fill="#ffd23f" ${line}/>
    <path d="M44 58l6-7 6 7-6 6z" fill="#ff9a3c" ${line}/>${eye(39, 48)}${eye(61, 48)}${blush(31, 60)}${blush(69, 60)}
    <path d="M22 62q-8 6 0 12" fill="#ffc21a" ${line}/><path d="M78 62q8 6 0 12" fill="#ffc21a" ${line}/>`,
  pig: `<path d="M24 36l-6-20 20 10zM76 36l6-20-20 10z" fill="#ff9ec0" ${line}/>
    <circle cx="50" cy="54" r="32" fill="#ffb3cc" ${line}/>
    <ellipse cx="50" cy="64" rx="13" ry="10" fill="#ff8ab4" ${line}/><ellipse cx="46" cy="64" rx="2.5" ry="4" fill="${O}"/><ellipse cx="54" cy="64" rx="2.5" ry="4" fill="${O}"/>
    ${eye(37, 48)}${eye(63, 48)}`,
  owl: `<path d="M22 34l-4-20 18 12zM78 34l4-20-18 12z" fill="#b36a2e" ${line}/>
    <ellipse cx="50" cy="56" rx="34" ry="36" fill="#c97a3a" ${line}/>
    <path d="M30 74q6-6 12 0M44 80q6-6 12 0M58 74q6-6 12 0" fill="none" stroke="#f2c38a" stroke-width="4" stroke-linecap="round"/>
    <circle cx="36" cy="46" r="13" fill="#fdf3e0" ${line}/><circle cx="64" cy="46" r="13" fill="#fdf3e0" ${line}/>
    ${eye(37, 47, 6)}${eye(63, 47, 6)}<path d="M45 56h10l-5 8z" fill="#ffc21a" ${line}/>`,
  fox: `<path d="M50 88L16 54 12 14l24 18h28l24-18-4 40z" fill="#ff8a3c" ${line}/>
    <path d="M20 22l12 10-10 4zM80 22l-12 10 10 4z" fill="#ffd9b8"/>
    <path d="M50 88L22 60c10 0 20 4 28 10 8-6 18-10 28-10z" fill="#fff6ea" ${line}/>
    <ellipse cx="50" cy="84" rx="5" ry="4" fill="${O}"/>${eye(36, 50)}${eye(64, 50)}`,
};

export const SPRITES = {
  apple: { name: '사과', tags: ['fruit', 'red'] },
  banana: { name: '바나나', tags: ['fruit', 'yellow'] },
  cherry: { name: '체리', tags: ['fruit', 'red'] },
  grape: { name: '포도', tags: ['fruit'] },
  star: { name: '별', tags: ['yellow', 'sky'] },
  bell: { name: '종', tags: ['yellow'] },
  heart: { name: '하트', tags: ['red'] },
  fish: { name: '물고기', tags: ['animal', 'water'] },
  rabbit: { name: '토끼', tags: ['animal'] },
  bear: { name: '곰', tags: ['animal'] },
  frog: { name: '개구리', tags: ['animal', 'water'] },
  chick: { name: '병아리', tags: ['animal', 'yellow'] },
  pig: { name: '돼지', tags: ['animal'] },
  owl: { name: '부엉이', tags: ['animal', 'sky'] },
  fox: { name: '여우', tags: ['animal'] },
};
export const ANIMALS = ['rabbit', 'bear', 'frog', 'chick', 'pig', 'owl', 'fox', 'fish'];
export const THINGS = ['apple', 'banana', 'cherry', 'grape', 'star', 'bell', 'heart'];

export function sprite(id, size = 48) {
  return `<svg class="sprite" viewBox="0 0 100 100" width="${size}" height="${size}">${DRAW[id]}</svg>`;
}

// Faces built from features. Each feature has a few values; two faces differ in at least one.
export const FACE = { skin: ['#f8d7b8', '#e2a878', '#a8714a'], hair: ['#2a2140', '#c9772f', '#f2d16b', '#9aa0b6'], glasses: [false, true], hat: [null, '#e8463a', '#3a6fe0'], beard: [false, true] };
export const FACE_KEYS = Object.keys(FACE);
export function face(f, size = 56) {
  const skin = FACE.skin[f.skin], hair = FACE.hair[f.hair];
  let s = `<circle cx="18" cy="56" r="8" fill="${skin}" ${line}/><circle cx="82" cy="56" r="8" fill="${skin}" ${line}/>`;
  s += `<ellipse cx="50" cy="54" rx="32" ry="34" fill="${skin}" ${line}/>`;
  s += `<path d="M18 50c0-26 16-34 32-34s32 8 32 34c-8-10-20-14-32-14-14 0-24 4-32 14z" fill="${hair}" ${line}/>`;
  if (f.hat !== null) {
    const c = FACE.hat[f.hat];
    s += `<path d="M20 34c2-18 14-26 30-26s28 8 30 26z" fill="${c}" ${line}/><path d="M12 36c20-6 56-6 76 0v6c-20-6-56-6-76 0z" fill="${c}" ${line}/>`;
  }
  s += eye(39, 56, 4.5) + eye(61, 56, 4.5);
  if (f.glasses) s += `<circle cx="38" cy="56" r="10" fill="#bfe9ff" fill-opacity=".35" stroke="${O}" stroke-width="3.5"/><circle cx="62" cy="56" r="10" fill="#bfe9ff" fill-opacity=".35" stroke="${O}" stroke-width="3.5"/><path d="M48 56h4" stroke="${O}" stroke-width="3.5"/>`;
  if (f.beard) s += `<path d="M22 64c4 22 16 26 28 26s24-4 28-26c-8 8-16 8-28 8s-20 0-28-8z" fill="${hair}" ${line}/>`;
  s += `<path d="M43 74q7 5 14 0" fill="none" stroke="#c9475a" stroke-width="3.5" stroke-linecap="round"/>`;
  return `<svg class="sprite" viewBox="0 0 100 100" width="${size}" height="${size}">${s}</svg>`;
}
export const sameFace = (a, b) => FACE_KEYS.every((k) => a[k] === b[k]);
