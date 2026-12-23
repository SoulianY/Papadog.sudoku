// The five categories and their minigames, in menu order.
import mole from './mole.js';
import dark from './dark.js';
import blur from './blur.js';
import pieces from './pieces.js';
import cage from './cage.js';
import reverse from './reverse.js';
import faces from './faces.js';
import hide from './hide.js';
import drop from './drop.js';
import sort from './sort.js';
import cube from './cube.js';
import scale from './scale.js';
import balloon from './balloon.js';
import hammer from './hammer.js';
import balls from './balls.js';
import clock from './clock.js';
import rail from './rail.js';
import patch from './patch.js';
import diff from './diff.js';
import topview from './topview.js';

export const CATS = [
  { id: 'intuition', name: '직감', icon: 'img/intuition.svg', about: '관찰력 · 순발력' },
  { id: 'memory', name: '기억', icon: 'img/memory.svg', about: '기억력 · 집중력' },
  { id: 'analysis', name: '분석', icon: 'img/analysis.svg', about: '논리 · 판단력' },
  { id: 'number', name: '숫자', icon: 'img/number.svg', about: '계산력 · 수리력' },
  { id: 'perception', name: '지각', icon: 'img/perception.svg', about: '공간 지각력' },
];

export const GAMES = [mole, dark, blur, pieces, cage, reverse, faces, hide, drop, sort, cube, scale, balloon, hammer, balls, clock, rail, patch, diff, topview];
