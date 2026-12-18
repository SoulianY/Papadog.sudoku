import * as engine from './engine.js';
import { draw, readColors, resetCamera } from './render.js';

const $ = (sel) => document.querySelector(sel);
const field = $('.field');
const canvas = $('canvas.sky');
const startDialog = $('dialog.start');
const pauseDialog = $('dialog.pause');
const overDialog = $('dialog.over');

// Altitude names shown under the floor count, by the floor they start at.
const ZONES = [[0, '하늘'], [20, '구름 위'], [40, '성층권'], [60, '달'], [90, '화성'], [120, '목성'], [160, '토성'], [200, '먼 우주']];
const zone = (floor) => ZONES.findLast(([f]) => floor >= f)[1];

const KEY = 'jump-best';
function loadBest() {
  try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; }
}
function saveBest(floor) {
  try { localStorage.setItem(KEY, String(floor)); } catch {}
}

let s = engine.newGame();
let running = false;
let last = 0;
let best = loadBest();

function render(dt) {
  field.classList.toggle('night', draw(canvas, s, dt));
  $('.floor').textContent = s.floor;
  $('.zone').textContent = zone(s.floor);
}

function frame(t) {
  if (!running) return;
  const dt = Math.min(t - last, 50) / 1000;
  last = t;
  const floor = s.floor;
  // Small steps keep landing checks exact at any frame rate.
  for (let left = dt; left > 0; left -= 1 / 120) engine.update(s, Math.min(left, 1 / 120));
  if (s.floor > floor) navigator.vibrate?.(8);
  render(dt);
  if (s.over) finish();
  else requestAnimationFrame(frame);
}

function start() {
  s = engine.newGame();
  resetCamera();
  resume();
}

function resume() {
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

function pause() {
  if (!running) return;
  running = false;
  pauseDialog.showModal();
}

function finish() {
  running = false;
  navigator.vibrate?.(40);
  if (s.floor > best) {
    best = s.floor;
    saveBest(best);
  }
  $('.final').textContent = `${s.floor}층`;
  $('.final-best').textContent = `${zone(s.floor)} · 최고 ${best}층`;
  overDialog.showModal();
}

field.addEventListener('pointerdown', (e) => { e.preventDefault(); if (running) engine.jump(s); });
addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); if (running) engine.jump(s); }
  if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') pause();
});

$('.pause-btn').addEventListener('click', pause);
$('.begin').addEventListener('click', () => { startDialog.close(); start(); });
$('.continue').addEventListener('click', () => { pauseDialog.close(); resume(); });
$('.restart').addEventListener('click', () => { pauseDialog.close(); start(); });
$('.again').addEventListener('click', () => { overDialog.close(); start(); });
for (const d of [startDialog, pauseDialog, overDialog]) d.addEventListener('cancel', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readColors(); render(0); });
addEventListener('resize', () => render(0));

readColors();
render(0);
$('.start-best').textContent = best ? `최고 ${best}층` : '';
startDialog.showModal();
navigator.serviceWorker?.register('../sw.js').catch(() => {});
