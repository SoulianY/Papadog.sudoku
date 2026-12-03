import { Board } from './board.js';
import { cellsOf, solved } from './patches.js';
import { loadBest, saveBest } from './storage.js';

const $ = (sel) => document.querySelector(sel);
const stages = await (await fetch('levels.json')).json();
const TOTAL = stages.length;
const best = loadBest();
let stage = 1, patches = [], history = [], startedAt = 0, timer = 0, won = false;

const firstOpen = () => { let s = 1; while (s < TOTAL && best[s] !== undefined) s++; return s; };
const clock = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

function show(id) {
  for (const el of document.querySelectorAll('main')) el.hidden = el.id !== id;
}

// Stages come grouped by board size, in order.
function sections() {
  const out = [];
  stages.forEach(({ size }, i) => {
    if (out.at(-1)?.size !== size) out.push({ size, from: i + 1, count: 0 });
    out.at(-1).count++;
  });
  return out;
}

function renderHome() {
  const done = Object.keys(best).length;
  $('.progress-text').textContent = `${done} / ${TOTAL}`;
  $('.progress-bar span').style.width = `${(done / TOTAL) * 100}%`;
  $('.continue').textContent = `${firstOpen()}단계 하기`;
  $('.sections').replaceChildren(...sections().map(({ size, from, count }) => {
    const section = document.createElement('section');
    section.innerHTML = `<h2>${size}×${size} <small>${from}–${from + count - 1}단계</small></h2><div class="stages"></div>`;
    for (let s = from; s < from + count; s++) {
      const btn = document.createElement('button');
      btn.textContent = s;
      if (best[s] !== undefined) btn.className = 'done';
      btn.addEventListener('click', () => openStage(s));
      section.querySelector('.stages').appendChild(btn);
    }
    return section;
  }));
}

const board = new Board($('.board'), {
  // A new patch replaces every patch it overlaps.
  onCommit(rect) {
    const { size } = stages[stage - 1];
    const cells = new Set(cellsOf(rect, size));
    change(patches.filter((p) => !cellsOf(p, size).some((x) => cells.has(x))).concat(rect));
  },
  // A tap on a patch removes it; a tap on open cloth makes a one-cell patch (returns false).
  onErase(cell) {
    const { size } = stages[stage - 1];
    const i = patches.findIndex((p) => cellsOf(p, size).includes(cell));
    if (i === -1) return false;
    change(patches.filter((_, j) => j !== i));
    return true;
  },
});

function change(next) {
  history.push(patches);
  patches = next;
  render();
  const { size, clues } = stages[stage - 1];
  if (solved(patches, clues, size)) win();
}

function render() {
  const { size, clues } = stages[stage - 1];
  board.render(patches, won);
  const covered = patches.reduce((n, p) => n + p.h * p.w, 0);
  $('.covered').textContent = `${covered} / ${size * size}`;
  $('.patch-count').textContent = `${patches.length} / ${clues.length}`;
  $('.undo').disabled = !history.length || won;
}

function openStage(s) {
  stage = s;
  const { size } = stages[s - 1];
  patches = [];
  history = [];
  won = false;
  $('.stage-title').textContent = `${s}단계`;
  $('.stage-sub').textContent = `${size}×${size} 판${best[s] !== undefined ? `, 최고 ${clock(best[s])}` : ''}`;
  $('.win').hidden = true;
  board.load(stages[s - 1]);
  render();
  show('play');
  startedAt = Date.now();
  clearInterval(timer);
  $('.time').textContent = clock(0);
  timer = setInterval(() => { $('.time').textContent = clock(Date.now() - startedAt); }, 1000);
}

function win() {
  won = true;
  clearInterval(timer);
  const ms = Date.now() - startedAt;
  $('.time').textContent = clock(ms);
  const record = best[stage] === undefined || ms < best[stage];
  if (record) { best[stage] = ms; saveBest(best); }
  render();
  navigator.vibrate?.(60);
  $('.win-time').textContent = `${clock(ms)} 만에 완성`;
  $('.win-record').hidden = !record;
  $('.next').hidden = stage >= TOTAL;
  // The finger has just lifted from the last patch; let the finished cloth show before the card.
  setTimeout(() => { if (won) $('.win').hidden = false; }, 900);
}

$('.undo').addEventListener('click', () => {
  if (!history.length || won) return;
  patches = history.pop();
  render();
});
$('.reset').addEventListener('click', () => { if (!won && patches.length) change([]); });
$('.continue').addEventListener('click', () => openStage(firstOpen()));
$('.back').addEventListener('click', () => { clearInterval(timer); renderHome(); show('home'); });
$('.next').addEventListener('click', () => openStage(stage + 1));
$('.again').addEventListener('click', () => openStage(stage));
$('.to-list').addEventListener('click', () => $('.back').click());

renderHome();
show('home');
navigator.serviceWorker?.register('../sw.js').catch(() => {});
