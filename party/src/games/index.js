// The seven minigames, their names and how each uses the three buttons (GDD §3.2, §5.4).
import * as photo from './photo.js';
import * as rope from './rope.js';
import * as bubble from './bubble.js';
import * as rps from './rps.js';
import * as fruit from './fruit.js';
import * as clock from './clock.js';
import * as dig from './dig.js';

export const GAMES = {
  photo: { ...photo, id: 'photo', name: '단체 사진', en: 'GROUP PHOTO!', cmd: '셋째가 웃는 박자에 찰칵!', unit: '장', prog: '잘 찍은', uses: [1] },
  rope: { ...rope, id: 'rope', name: '밧줄 오르기', en: 'ROPE CLIMB!', cmd: '번갈아 눌러 올라가!', unit: '칸', prog: '높이', uses: [0, 2] },
  bubble: { ...bubble, id: 'bubble', name: '비눗방울 짝', en: 'BUBBLE CLAP!', cmd: '같이 눌러 짝!', unit: '개', prog: '터뜨린', uses: [0, 2] },
  rps: { ...rps, id: 'rps', name: '가위바위보 명령', en: 'ROCK PAPER ORDER!', cmd: '명령대로 내!', unit: '개', prog: '맞힌', uses: [0, 1, 2] },
  fruit: { ...fruit, id: 'fruit', name: '과일 바구니', en: 'FRUIT CATCH!', cmd: '닿을 때 받아!', unit: '개', prog: '받은', uses: [0, 1, 2] },
  clock: { ...clock, id: 'clock', name: '마음 시계', en: 'INNER CLOCK!', cmd: '마음속으로 세고 딱!', unit: '점', prog: '합계', uses: [0, 1, 2] },
  dig: { ...dig, id: 'dig', name: '땅파기', en: 'BONUS DIG!', cmd: '마구 눌러 파!', unit: '점', prog: '깊이', uses: [0, 1, 2], bonus: true },
};

// One lap = 6 games + 2 bonus, fixed order.
export const ORDER = ['photo', 'rope', 'bubble', 'dig', 'rps', 'fruit', 'clock', 'dig'];
export const PRACTICE = ['photo', 'rope', 'bubble', 'rps', 'fruit', 'clock', 'dig'];
