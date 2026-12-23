// Screens: home (#), a category's minigames (#cat/<category>), one minigame (#play/<game>) and the
// daily test (#test: one random minigame from each category, then the brain temperature).
import { CATS, GAMES } from './games/index.js';
import { run, DURATION } from './play.js';
import { h, btn, onTap } from './ui.js';
import { load, saveGame, saveTest, temperature, today, STAR } from './store.js';

const $ = (s, root = document) => root.querySelector(s);
const screens = { home: $('main.home'), cat: $('main.cat'), play: $('main.play') };
const P = screens.play;
const view = {
  score: $('.score b', P), time: $('.time', P), combo: $('.combo', P),
  lv: $('.stagebar .lv', P), fill: $('.stagebar .fill', P), stars: [...P.querySelectorAll('.stagebar .stars i')],
  stage: $('.stage', P), pad: $('.pad', P), flash: $('.flash', P), pop: $('.pop', P),
};
const catOf = (id) => CATS.find((c) => c.id === id);
const gameOf = (id) => GAMES.find((g) => g.id === id);
const WHO = { raccoon: 'img/s/raccoon.png', cat: 'img/s/cat.png' };
let game = null; // the minigame on screen: { stop, pause, resume }

function showScreen(name) {
  for (const [k, el] of Object.entries(screens)) el.hidden = k !== name;
  scrollTo(0, 0);
}

function stars(catId, d) {
  return h('span.stars', {}, ...GAMES.filter((g) => g.cat === catId).map((g) => h(`i${(d.games[g.id] ?? 0) >= STAR ? '.on' : ''}`, {}, '★')));
}

function home() {
  const d = load();
  const t = today(d);
  $('.today').textContent = t ? `${t.toFixed(1)}°C` : '--.-°C';
  $('.temp .best').textContent = d.temp ? `최고 ${d.temp.toFixed(1)}°C` : '오늘 측정 전';
  $('.cats').replaceChildren(...CATS.map((c) => h('a.tile', { href: `#cat/${c.id}`, 'data-cat': c.id },
    h('img', { src: c.icon, alt: '' }), h('b', {}, c.name), stars(c.id, d))));
  showScreen('home');
}

function category(id) {
  const c = catOf(id);
  if (!c) return (location.hash = '');
  const d = load();
  const S = screens.cat;
  S.dataset.cat = id;
  $('.chip img', S).src = c.icon;
  $('.chip span', S).textContent = `${c.name} · ${c.about}`;
  $('.talk .line', S).textContent = '어떤 게임부터 해 볼까?';
  $('.list', S).replaceChildren(...GAMES.filter((g) => g.cat === id).map((g, i) => {
    const best = d.games[g.id] ?? 0;
    return h('li', {}, h('a.game', { href: `#play/${g.id}` },
      h('span.no', {}, String(i + 1)),
      h('span.thumb', { html: g.thumb }),
      h('b', {}, g.name),
      best ? h('span.rec', {}, best >= STAR ? '★' : '', best.toLocaleString()) : h('span.rec.none', {}, '처음')));
  }));
  showScreen('cat');
}

// The card over the play screen (ready, result).
function card(...kids) {
  const layer = $('.card-layer', P);
  $('.card', P).replaceChildren(...kids);
  layer.hidden = false;
}
const closeCard = () => { $('.card-layer', P).hidden = true; };

let current = null; // the minigame's definition, for the hint button
function setup(g) {
  current = g;
  P.dataset.cat = g.cat;
  P.dataset.game = g.id;
  $('.area', P).textContent = `${catOf(g.cat).name} 영역`;
  $('.title', P).textContent = g.name;
  $('.who', P).src = WHO[g.who];
  const bubble = $('.bubble', P);
  bubble.innerHTML = g.line;
  bubble.classList.remove('tip');
  const t = today();
  $('.temp-pill b', P).textContent = t ? `${t.toFixed(1)}°C` : '--.-°C';
  $('.best b', P).textContent = (load().games[g.id] ?? 0).toLocaleString();
  view.stage.replaceChildren();
  view.pad.replaceChildren();
  view.flash.replaceChildren();
  view.score.innerHTML = '<i>00,00</i>0';
  view.combo.textContent = '';
  view.time.textContent = `${DURATION.toFixed(1)}s`;
  view.time.classList.remove('low');
  view.lv.textContent = '01';
  view.fill.style.width = '10%';
  view.stars.forEach((s) => s.classList.remove('on'));
}

// Bottom bar: pause (the round on screen is dropped; resuming deals a new one) and hint (the bubble says it).
onTap($('.pause', P), () => {
  if (!game) return;
  game.pause();
  card(h('h2', {}, '일시정지'), btn('계속하기', () => { closeCard(); game?.resume(); }, 'cta'),
    btn('그만하기', () => { location.hash = $('.quit', P).getAttribute('href'); }, 'ghost'));
});
onTap($('.hint', P), () => {
  const bubble = $('.bubble', P);
  const tip = !bubble.classList.contains('tip');
  bubble.innerHTML = tip ? current.hint : current.line;
  bubble.classList.toggle('tip', tip);
});

// A number that counts up from 0 (results feel earned).
function countUp(to, fmt, cls = '') {
  const el = h(`div.num${cls}`, {}, fmt(0));
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / 650);
    el.textContent = fmt(k === 1 ? to : Math.round(to * k * 10) / 10);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return el;
}
const pts = (n) => `${Math.round(n).toLocaleString()}점`;

function ready(g, label, onStart) {
  card(h('div.sub', {}, label), h('h2', {}, g.name),
    h('div.hero-thumb', { html: g.thumb }, h('img', { src: WHO[g.who], alt: '' })),
    h('p', { html: g.line }), h('p.note', {}, g.hint), btn('시작', () => { closeCard(); onStart(); }, 'cta'));
}

function practice(id) {
  const g = gameOf(id);
  if (!g) return (location.hash = '');
  showScreen('play');
  $('.quit', P).href = `#cat/${g.cat}`;
  const go = () => {
    setup(g);
    ready(g, `${catOf(g.cat).name} · 36초`, () => {
      game = run(g, view, (score) => {
        game = null;
        const before = load().games[g.id] ?? 0;
        const best = saveGame(g.id, score);
        const record = score > before && before > 0;
        card(h('div.sub', {}, g.name), h('h2', {}, record ? '최고 기록!' : '끝!'), countUp(score, pts, record ? '.win' : ''),
          h('p.note', {}, `최고 ${best.toLocaleString()}점${best >= STAR ? ' · ★' : ` · ★까지 ${STAR}점`}`),
          btn('다시 하기', go, 'cta'), btn('목록으로', () => { location.hash = `#cat/${g.cat}`; }, 'ghost'));
      });
    });
  };
  go();
}

function test() {
  const picks = CATS.map((c) => {
    const list = GAMES.filter((g) => g.cat === c.id);
    return list[Math.floor(Math.random() * list.length)];
  });
  const scores = [];
  showScreen('play');
  $('.quit', P).href = '#';
  const step = (i) => {
    const g = picks[i];
    setup(g);
    ready(g, `매일 3분 테스트 · ${i + 1}/5 · ${catOf(g.cat).name}`, () => {
      game = run(g, view, (score) => {
        game = null;
        scores.push(score);
        saveGame(g.id, score);
        if (i + 1 < picks.length) {
          card(h('div.sub', {}, `${i + 1}/5 · ${g.name}`), countUp(score, pts), btn('다음 게임 ▶', () => step(i + 1), 'cta'));
        } else result();
      });
    });
  };
  const result = () => {
    const total = scores.reduce((a, b) => a + b, 0);
    const temp = temperature(total);
    const before = load().temp;
    const d = saveTest(temp);
    P.dataset.cat = 'intuition';
    card(h('div.sub', {}, '매일 3분 테스트 결과'), h('h2', {}, '오늘의 두뇌 온도'), countUp(temp, (n) => `${n.toFixed(1)}°C`, temp > before ? '.win' : ''),
      h('div.bars', {}, ...picks.map((g, i) => h('div', { 'data-cat': g.cat }, h('b', {}, catOf(g.cat).name),
        h('span', {}, h('i', { style: { width: `${Math.min(100, scores[i] / 8)}%` } })), h('em', {}, scores[i].toLocaleString())))),
      h('p.note', {}, temp > before ? '최고 기록이에요!' : `최고 ${d.temp.toFixed(1)}°C · 총 ${total.toLocaleString()}점`),
      btn('처음으로', () => { location.hash = ''; }, 'cta'));
  };
  step(0);
}

function route() {
  game?.stop();
  game = null;
  closeCard();
  const [kind, id] = location.hash.slice(1).split('/');
  if (kind === 'cat') category(id);
  else if (kind === 'play') practice(id);
  else if (kind === 'test') test();
  else home();
}

// Pressed look for everything tappable (works on iOS, where :active needs help).
addEventListener('pointerdown', (e) => e.target.closest?.('.btn, .back, .tile, .game, .cta, .bottom button')?.classList.add('press'));
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => document.querySelectorAll('.press').forEach((el) => el.classList.remove('press')));

addEventListener('hashchange', route);
route();
navigator.serviceWorker?.register('../sw.js').catch(() => {});
