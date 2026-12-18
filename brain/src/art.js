// Pixel art drawn in code: 12×12 sprites (things and animals) with an automatic dark outline,
// and faces built from features (for the face-memory game). Everything renders to SVG strings.
const PAL = {
  k: '#2a2140', w: '#fbf7ee', r: '#e8463a', R: '#a52a22', y: '#ffd23f', Y: '#c99a12', g: '#58c561', G: '#2f7d3a',
  b: '#a8744a', B: '#6e4528', p: '#ff9ec0', P: '#e06690', o: '#ff9a3c', O: '#c76a1c', s: '#56b8f0', e: '#1d1630',
  l: '#e8d2b0', m: '#9aa0b6',
};

export const SPRITES = {
  apple: { name: '사과', tags: ['fruit', 'red'], rows: [
    '......G.....', '.....G..gg..', '..rrrGrgg...', '.rrrrrrrrr..', 'rrwrrrrrrrr.', 'rwrrrrrrrrr.',
    'rrrrrrrrrrr.', 'rrrrrrrrrrR.', 'rrrrrrrrrRR.', '.rrrrrrrRR..', '..rrRRRRR...', '............'] },
  banana: { name: '바나나', tags: ['fruit', 'yellow'], rows: [
    '..........B.', '.........yY.', '........yyY.', '.......yyyY.', '......yyyY..', '....yyyyY...',
    '..yyyyyY....', 'yyyyyyY.....', '.yyyYY......', '..YY........', '............', '............'] },
  cherry: { name: '체리', tags: ['fruit', 'red'], rows: [
    '.......G....', '......GG....', '.....G.G....', '....G...G...', '...G....G...', '..rr....rr..',
    '.rrrr..rrrr.', '.rwrr..rwrr.', '.rrrr..rrrr.', '..rR....rR..', '............', '............'] },
  grape: { name: '포도', tags: ['fruit'], rows: [
    '.....G......', '.....GGG....', '...pPpP.....', '..PpPpPp....', '..pPpPpP....', '...PpPpP....',
    '...pPpPp....', '....PpP.....', '....pP......', '............', '............', '............'] },
  star: { name: '별', tags: ['yellow', 'sky'], rows: [
    '.....yy.....', '.....yy.....', '....yyyy....', 'yyyyyyyyyyyy', '.yyyyyyyyyy.', '..yyyyyyyy..',
    '...yyyyyy...', '...yyyyyy...', '..yyy..yyy..', '..yy....yy..', '.yy......yy.', '............'] },
  bell: { name: '종', tags: ['yellow'], rows: [
    '.....yy.....', '....yyyy....', '...yyyyyy...', '...ywyyyy...', '..yywyyyyy..', '..yyyyyyyy..',
    '..yyyyyyyy..', '.yyyyyyyyyy.', 'YYYYYYYYYYYY', '.....oo.....', '............', '............'] },
  heart: { name: '하트', tags: ['red'], rows: [
    '............', '.rr....rr...', 'rrrr..rrrr..', 'rwrrrrrrrr..', 'rrrrrrrrrr..', 'rrrrrrrrrr..',
    '.rrrrrrrr...', '..rrrrrr....', '...rrrr.....', '....rr......', '............', '............'] },
  fish: { name: '물고기', tags: ['animal', 'water'], rows: [
    '............', '............', '.....ss.....', '...ssssss..s', '..ssssssss.s', '.sesssssssss',
    '.ssssssssss.', '..ssssssss.s', '...ssssss..s', '.....ss.....', '............', '............'] },
  rabbit: { name: '토끼', tags: ['animal'], rows: [
    '..ww....ww..', '..wp....pw..', '..wp....pw..', '..ww....ww..', '..wwwwwwww..', '.wwwwwwwwww.',
    '.wwewwwweww.', '.wwwwwwwwww.', '.wpwwppwwpw.', '..wwwwwwww..', '...wwwwww...', '............'] },
  bear: { name: '곰', tags: ['animal'], rows: [
    '..bb....bb..', '.bBb....bBb.', '.bbbbbbbbbb.', '..bbbbbbbb..', '.bbbbbbbbbb.', '.bbebbbbebb.',
    '.bbbbbbbbbb.', '.bbbllllbbb.', '.bbblkklbbb.', '..bbllllbb..', '...bbbbbb...', '............'] },
  frog: { name: '개구리', tags: ['animal', 'water'], rows: [
    '..gg....gg..', '.gwwg..gwwg.', '.gwkg..gwkg.', '.gggggggggg.', 'gggggggggggg', 'gggggggggggg',
    'ggkggggggkgg', 'gggkkkkkkggg', '.gggggggggg.', '..gggggggg..', '............', '............'] },
  chick: { name: '병아리', tags: ['animal', 'yellow'], rows: [
    '.....yy.....', '....yyyy....', '..yyyyyyyy..', '.yyyyyyyyyy.', '.yyeyyyyeyy.', '.yyyyooyyyy.',
    '.yyyyooyyyy.', '.yyyyyyyyyy.', '..yyyyyyyy..', '...yyyyyy...', '....o..o....', '...oo..oo...'] },
  pig: { name: '돼지', tags: ['animal'], rows: [
    '..pp....pp..', '.pPp....pPp.', '.pppppppppp.', 'pppppppppppp', 'ppeppppppepp', 'pppppppppppp',
    'pppPPPPPPppp', 'pppPkPPkPppp', 'pppPPPPPPppp', '.pppppppppp.', '..pppppppp..', '............'] },
  owl: { name: '부엉이', tags: ['animal', 'sky'], rows: [
    '.o........o.', '.oo......oo.', '.oooooooooo.', 'oowwwoowwwoo', 'owwkwyywkwwo', 'oowwwyywwwoo',
    'oooooooooooo', 'oOoOoOoOoOoo', 'oooooooooooo', '.oOoOoOoOoo.', '..oooooooo..', '...y....y...'] },
  fox: { name: '여우', tags: ['animal'], rows: [
    'o..........o', 'oo........oo', 'ooo......ooo', 'oooooooooooo', 'ooeooooooeoo', 'oooooooooooo',
    'wwwoooooowww', '.wwwwkkwwww.', '..wwwwwwww..', '...wwwwww...', '............', '............'] },
};
export const ANIMALS = ['rabbit', 'bear', 'frog', 'chick', 'pig', 'owl', 'fox', 'fish'];
export const THINGS = ['apple', 'banana', 'cherry', 'grape', 'star', 'bell', 'heart'];

// Colour grid of a sprite (null = empty), with a 1-pixel outline around the shape.
export function grid(id) {
  const rows = SPRITES[id].rows;
  const n = 14;
  const g = Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => {
    const c = rows[y - 1]?.[x - 1];
    return c && c !== '.' ? PAL[c] : null;
  }));
  return g.map((row, y) => row.map((c, x) => c ?? ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx]) ? PAL.k : null)));
}

const rects = (g) => g.flatMap((row, y) => row.map((c, x) => (c ? `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c}"/>` : ''))).join('');
export function sprite(id, size = 48) {
  return `<svg class="sprite" viewBox="0 0 14 14" width="${size}" height="${size}" shape-rendering="crispEdges">${rects(grid(id))}</svg>`;
}

// Faces: 12×12 heads from features. Each feature has a few values; two faces differ in at least one.
export const FACE = { skin: ['#f6d2b0', '#e0a77a', '#a8714a'], hair: ['#2a2140', '#c9772f', '#f2d16b', '#9aa0b6'], glasses: [false, true], hat: [null, '#e8463a', '#3a6fe0'], beard: [false, true] };
export const FACE_KEYS = Object.keys(FACE);
export function face(f, size = 56) {
  const P = [];
  const px = (x, y, w, h, c) => P.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
  const skin = FACE.skin[f.skin], hair = FACE.hair[f.hair];
  px(2, 3, 10, 10, '#2a2140'); px(3, 4, 8, 8, skin); px(1, 6, 1, 3, '#2a2140'); px(12, 6, 1, 3, '#2a2140'); px(2, 7, 1, 1, skin); px(11, 7, 1, 1, skin);
  px(3, 3, 8, 2, hair); px(2, 4, 1, 3, hair); px(11, 4, 1, 3, hair);
  if (f.hat !== null) { const c = FACE.hat[f.hat]; px(2, 1, 10, 3, '#2a2140'); px(3, 1, 8, 2, c); px(1, 3, 12, 1, c); }
  px(5, 7, 1, 1, '#1d1630'); px(8, 7, 1, 1, '#1d1630');
  if (f.glasses) { px(4, 6, 3, 3, '#2a2140'); px(7, 6, 3, 3, '#2a2140'); px(5, 7, 1, 1, '#bfe9ff'); px(8, 7, 1, 1, '#bfe9ff'); }
  if (f.beard) { px(4, 10, 6, 2, hair); px(6, 10, 2, 1, '#c9475a'); } else px(6, 10, 2, 1, '#c9475a');
  return `<svg class="sprite" viewBox="0 0 14 14" width="${size}" height="${size}" shape-rendering="crispEdges">${P.join('')}</svg>`;
}
export const sameFace = (a, b) => FACE_KEYS.every((k) => a[k] === b[k]);
