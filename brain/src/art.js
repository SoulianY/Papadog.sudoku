// Pictures for the minigames: cut-outs from the design mockups (img/s/<id>.png), plus faces for
// the face-memory game (an animal head with accessories drawn on top).
export const SPRITES = {
  apple: { name: '사과', tags: ['fruit', 'red'] },
  strawberry: { name: '딸기', tags: ['fruit', 'red'] },
  watermelon: { name: '수박', tags: ['fruit', 'green'] },
  banana: { name: '바나나', tags: ['fruit', 'yellow'] },
  grape: { name: '포도', tags: ['fruit'] },
  star: { name: '별', tags: ['yellow'] },
  bell: { name: '종', tags: ['yellow'] },
  key: { name: '열쇠', tags: ['yellow'] },
  leaf: { name: '나뭇잎', tags: ['green'] },
  car: { name: '자동차', tags: ['red', 'ride'] },
  helicopter: { name: '헬리콥터', tags: ['red', 'ride', 'fly'] },
  deer: { name: '사슴', tags: ['animal'] },
  rabbit: { name: '토끼', tags: ['animal'] },
  fox: { name: '여우', tags: ['animal'] },
  owlet: { name: '부엉이', tags: ['animal', 'fly'] },
  eagle: { name: '독수리', tags: ['animal', 'fly'] },
  pigeon: { name: '비둘기', tags: ['animal', 'fly'] },
  bee: { name: '꿀벌', tags: ['animal', 'fly', 'yellow'] },
  puppy: { name: '강아지', tags: ['animal'] },
  kitty: { name: '고양이', tags: ['animal'] },
  bear: { name: '곰', tags: ['animal'] },
};
export const THINGS = ['apple', 'strawberry', 'watermelon', 'banana', 'grape', 'star', 'bell', 'key', 'leaf', 'car', 'helicopter'];
export const ANIMALS = ['deer', 'rabbit', 'fox', 'owlet', 'eagle', 'pigeon', 'bee', 'puppy', 'kitty', 'bear'];

export const img = (id) => `img/s/${id}.png`;
export function sprite(id, size = 48) {
  return `<img class="sprite" src="${img(id)}" width="${Math.round(size)}" height="${Math.round(size)}" alt="" draggable="false">`;
}

// Faces: an animal head plus glasses, a cap and a bow tie. Two faces differ in at least one feature.
export const FACE = { animal: ['puppy', 'kitty', 'bunny', 'bear'], glasses: [false, true], hat: [null, '#e8463a', '#3a6fe0'], tie: [null, '#2fa84a', '#e8463a'] };
export const FACE_KEYS = Object.keys(FACE);
// Where the eyes and the top of the head sit in each picture (percent of the square box).
const ANCHOR = { puppy: { eye: 47, top: 17 }, kitty: { eye: 55, top: 22 }, bunny: { eye: 68, top: 46 }, bear: { eye: 46, top: 14 } };
const O = '#1a1030';
export function face(f, size = 56) {
  const a = ANCHOR[f.animal];
  let s = '';
  if (f.hat) s += `<path d="M30 ${a.top + 2}c0-14 9-20 20-20s20 6 20 20z" fill="${f.hat}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>`
    + `<path d="M30 ${a.top + 2}h44c4 0 6 3 4 6H30z" fill="${f.hat}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>`
    + `<rect x="46" y="${a.top - 10}" width="8" height="7" rx="2" fill="#fff" opacity=".85"/>`;
  if (f.glasses) s += `<g fill="#bfe9ff" fill-opacity=".25" stroke="${O}" stroke-width="3.2"><circle cx="38" cy="${a.eye}" r="9"/><circle cx="62" cy="${a.eye}" r="9"/></g>`
    + `<path d="M47 ${a.eye}h6" stroke="${O}" stroke-width="3.2"/>`;
  if (f.tie) s += `<path d="M50 92l-14-8v16zM50 92l14-8v16z" fill="${f.tie}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><rect x="45" y="87" width="10" height="10" rx="3" fill="${f.tie}" stroke="${O}" stroke-width="3"/>`;
  return `<span class="face-pic" style="width:${size}px;height:${size}px"><img src="${img(f.animal)}" alt="" draggable="false"><svg viewBox="0 0 100 100">${s}</svg></span>`;
}
export const sameFace = (a, b) => FACE_KEYS.every((k) => a[k] === b[k]);
