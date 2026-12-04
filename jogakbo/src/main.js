import { Board } from './board.js';
import { solved } from './patches.js';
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

// The stage list in groups of 100.
const GROUP = 100;
const sections = () => Array.from({ length: Math.ceil(TOTAL / GROUP) }, (_, i) => ({ from: i * GROUP + 1, count: Math.min(GROUP, TOTAL - i * GROUP) }));

function renderHome() {
  const done = Object.keys(best).length;
  $('.progress-text').textContent = `${done} / ${TOTAL}`;
  $('.progress-bar span').style.width = `${(done / TOTAL) * 100}%`;
  $('.continue').textContent = `${firstOpen()}단계 하기`;
  $('.sections').replaceChildren(...sections().map(({ from, count }) => {
    const section = document.createElement('section');
    section.innerHTML = `<h2>${from}–${from + count - 1}단계</h2><div class="stages"></div>`;
    for (let s = from; s < from + count; s++) {
      const btn = document.createElement('button');
      btn.textContent = s;
      btn.classList.toggle('done', best[s] !== undefined);
      btn.classList.toggle('hard', stages[s - 1].level >= 6);
      btn.addEventListener('click', () => go(s));
      section.querySelector('.stages').appendChild(btn);
    }
    return section;
  }));
}

const board = new Board($('.board'), {
  // A drawn patch never overlaps others; when the stroke resized a patch, it takes that patch's place.
  onCommit: (rect, grown) => change(patches.filter((p) => p !== grown).concat(rect)),
  onErase: (patch) => change(patches.filter((p) => p !== patch)),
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
  const { size, level } = stages[s - 1];
  patches = [];
  history = [];
  won = false;
  $('.stage-title').textContent = `${s}단계`;
  $('.stage-sub').textContent = `난이도 ${level} · ${size}×${size}${best[s] !== undefined ? `, 최고 ${clock(best[s])}` : ''}`;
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
// Each stage has its own address (#12), so the phone's back gesture returns to the list.
let navigated = false; // whether this visit pushed a stage (else ‹ must not leave the page)
const go = (s) => { navigated = true; location.hash = s; };
function route() {
  const s = Number(location.hash.slice(1));
  if (Number.isInteger(s) && s >= 1 && s <= TOTAL) return openStage(s);
  clearInterval(timer);
  renderHome();
  show('home');
}
addEventListener('hashchange', route);

$('.continue').addEventListener('click', () => go(firstOpen()));
$('.back').addEventListener('click', () => (navigated ? history.back() : location.replace('#')));
$('.next').addEventListener('click', () => location.replace(`#${stage + 1}`));
$('.again').addEventListener('click', () => openStage(stage));
$('.to-list').addEventListener('click', () => $('.back').click());

const help = $('.help');
for (const btn of document.querySelectorAll('.help-open')) btn.addEventListener('click', () => help.showModal());
$('.help-close').addEventListener('click', () => help.close());
help.addEventListener('click', (e) => { if (e.target === help) help.close(); }); // a tap outside the sheet

route();
navigator.serviceWorker?.register('../sw.js').catch(() => {});
