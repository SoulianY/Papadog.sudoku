import { Board, STAR } from './board.js';
import { solved, clashes } from './rules.js';
import { loadBest, saveBest } from './storage.js';

const $ = (sel) => document.querySelector(sel);
const stages = await (await fetch('levels.json')).json();
const TOTAL = stages.length;
const best = loadBest();
let stage = 1, marks = new Map(), moves = [], startedAt = 0, timer = 0, won = false;

const firstOpen = () => { let s = 1; while (s < TOTAL && best[s] !== undefined) s++; return s; };
const clock = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const starsOf = (m) => new Set([...m].filter(([, v]) => v === 'star').map(([x]) => x));

function show(id) {
  for (const el of document.querySelectorAll('main')) el.hidden = el.id !== id;
}

// The stage list in groups of 100; harder stages (6–7) carry a dot.
const GROUP = 100;
function renderHome() {
  const done = Object.keys(best).length;
  $('.progress-text').textContent = `${done} / ${TOTAL}`;
  $('.progress-bar span').style.width = `${(done / TOTAL) * 100}%`;
  $('.continue').textContent = `${firstOpen()}단계 하기`;
  const groups = Array.from({ length: Math.ceil(TOTAL / GROUP) }, (_, i) => i * GROUP + 1);
  $('.sections').replaceChildren(...groups.map((from) => {
    const to = Math.min(TOTAL, from + GROUP - 1);
    const section = document.createElement('section');
    section.innerHTML = `<h2>${from}–${to}단계</h2><div class="stages"></div>`;
    for (let s = from; s <= to; s++) {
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

// The little star next to the count uses the board's star shape.
$('.meter polygon').setAttribute('points', STAR);

const board = new Board($('.play-board'), {
  onChange(cells, mark) {
    const next = new Map(marks);
    for (const x of cells) { if (mark) next.set(x, mark); else next.delete(x); }
    moves.push(marks);
    marks = next;
    render();
    if (solved(starsOf(marks), stages[stage - 1])) win();
  },
});

function render() {
  const { size } = stages[stage - 1];
  board.render(marks, won);
  // Only stars that break no rule count.
  const placed = starsOf(marks);
  $('.star-count').textContent = `${placed.size - clashes(placed, stages[stage - 1]).size}/${size}`;
  $('.undo').disabled = !moves.length || won;
  $('.reset').disabled = !marks.size || won;
}

function openStage(s) {
  stage = s;
  const { size, level } = stages[s - 1];
  marks = new Map();
  moves = [];
  won = false;
  $('.stage-title').textContent = `${s}단계`;
  $('.stage-sub').textContent = `${size}×${size} 판, 난이도 ${level}${best[s] !== undefined ? `, 최고 ${clock(best[s])}` : ''}`;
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
  setTimeout(() => { if (won) $('.win').hidden = false; }, 900);
}

$('.undo').addEventListener('click', () => {
  if (!moves.length || won) return;
  marks = moves.pop();
  render();
});
$('.reset').addEventListener('click', () => {
  if (won || !marks.size) return;
  moves.push(marks);
  marks = new Map();
  render();
});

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

// The finished example on the start screen.
const sample = new Board($('.sample'), { onChange() {} });
sample.load({ size: 5, regions: '0000102211222223322244442' });
sample.render(new Map([1, 9, 12, 15, 23].map((x) => [x, 'star'])), false);

route();
navigator.serviceWorker?.register('../sw.js').catch(() => {});
