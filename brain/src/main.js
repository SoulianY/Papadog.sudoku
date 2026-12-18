// Screens: home (#), a category's minigames (#cat/<category>), one minigame (#play/<game>) and the
// daily test (#test: one random minigame from each category, then the brain temperature).
import { CATS, GAMES } from './games/index.js';
import { run, DURATION } from './play.js';
import { h, btn } from './ui.js';
import { load, saveGame, saveTest, temperature, today, STAR } from './store.js';

const $ = (s, root = document) => root.querySelector(s);
const screens = { home: $('main.home'), cat: $('main.cat'), play: $('main.play') };
const P = screens.play;
const view = {
  score: $('.score b', P), bar: $('.bar', P), time: $('.time', P), lv: $('.lv-dots', P), combo: $('.combo', P),
  stage: $('.stage', P), pad: $('.pad', P), flash: $('.flash', P), pop: $('.pop', P),
};
const catOf = (id) => CATS.find((c) => c.id === id);
const gameOf = (id) => GAMES.find((g) => g.id === id);
const WHO = { raccoon: 'img/raccoon.png', cat: 'img/cat.png' };
let stop = null; // stops the minigame on screen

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
  $('.today').textContent = t ? `${t.toFixed(1)}°C` : '측정 전';
  $('.cats').replaceChildren(...CATS.map((c) => h('a.tile.px', { href: `#cat/${c.id}`, 'data-cat': c.id },
    h('img', { src: c.icon, alt: '' }), h('b', {}, c.name), stars(c.id, d))));
  $('.best-temp').textContent = d.temp ? `최고 두뇌 온도 ${d.temp.toFixed(1)}°C` : '테스트는 분야마다 한 게임씩, 모두 3분이에요';
  showScreen('home');
}

function category(id) {
  const c = catOf(id);
  if (!c) return (location.hash = '');
  const d = load();
  const S = screens.cat;
  S.dataset.cat = id;
  $('.chip img', S).src = c.icon;
  $('.chip span', S).textContent = c.name;
  $('.cat-talk .line', S).innerHTML = `${c.about},<br>어떤 게임부터 해 볼까?`;
  $('.list', S).replaceChildren(...GAMES.filter((g) => g.cat === id).map((g, i) => {
    const best = d.games[g.id] ?? 0;
    return h('li', {}, h('a.game', { href: `#play/${g.id}` },
      h('span.thumb', { html: g.thumb }, h('span.no', {}, String(i + 1))),
      h('span.txt', {}, h('b', {}, g.name), h('small', {}, g.desc)),
      h('span.rec', {}, h('small', {}, best >= STAR ? '★ 최고' : '최고'), best ? h('b', {}, best.toLocaleString()) : h('em', {}, '기록 없음'))));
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

function setup(g) {
  P.dataset.cat = g.cat;
  P.dataset.game = g.id;
  const c = catOf(g.cat);
  $('.chip img', P).src = c.icon;
  $('.chip span', P).textContent = c.name;
  $('.title', P).textContent = g.name;
  $('.face img', P).src = WHO[g.who];
  $('.line', P).innerHTML = g.line;
  $('.hint', P).textContent = g.hint;
  view.stage.replaceChildren();
  view.pad.replaceChildren();
  view.flash.replaceChildren();
  view.score.textContent = '0';
  view.combo.textContent = '';
  view.time.textContent = `0:${DURATION}`;
}

function ready(g, label, onStart) {
  card(h('div.sub', {}, label), h('h2', {}, g.name), h('img.who', { src: WHO[g.who], alt: '' }), h('p', { html: g.line }),
    h('p.note', {}, g.hint), btn('시작', () => { closeCard(); onStart(); }));
}

function practice(id) {
  const g = gameOf(id);
  if (!g) return (location.hash = '');
  showScreen('play');
  $('.quit', P).href = `#cat/${g.cat}`;
  const go = () => {
    setup(g);
    ready(g, `${catOf(g.cat).name} · 36초`, () => {
      stop = run(g, view, (score) => {
        stop = null;
        const before = load().games[g.id] ?? 0;
        const best = saveGame(g.id, score);
        card(h('div.sub', {}, g.name), h('h2', {}, score > before && before > 0 ? '최고 기록!' : '끝!'), h('div.num', {}, `${score.toLocaleString()}점`),
          h('p.note', {}, `최고 ${best.toLocaleString()}점${best >= STAR ? ' · ★' : ` · ★까지 ${STAR}점`}`),
          btn('다시 하기', go), btn('목록으로', () => { location.hash = `#cat/${g.cat}`; }, 'alt'));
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
      stop = run(g, view, (score) => {
        stop = null;
        scores.push(score);
        saveGame(g.id, score);
        if (i + 1 < picks.length) {
          card(h('div.sub', {}, `${i + 1}/5 · ${g.name}`), h('div.num', {}, `${score.toLocaleString()}점`), btn('다음 게임', () => step(i + 1)));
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
    card(h('div.sub', {}, '매일 3분 테스트 결과'), h('h2', {}, '오늘의 두뇌 온도'), h('div.num', {}, `${temp.toFixed(1)}°C`),
      h('div.bars', {}, ...picks.map((g, i) => h('div', { 'data-cat': g.cat }, h('b', {}, catOf(g.cat).name),
        h('span', {}, h('i', { style: { width: `${Math.min(100, scores[i] / 8)}%` } })), h('em', {}, scores[i].toLocaleString())))),
      h('p.note', {}, temp > before ? '최고 기록이에요!' : `최고 ${d.temp.toFixed(1)}°C · 총 ${total.toLocaleString()}점`),
      btn('처음으로', () => { location.hash = ''; }));
  };
  step(0);
}

function route() {
  stop?.();
  stop = null;
  closeCard();
  const [kind, id] = location.hash.slice(1).split('/');
  if (kind === 'cat') category(id);
  else if (kind === 'play') practice(id);
  else if (kind === 'test') test();
  else home();
}

addEventListener('hashchange', route);
route();
navigator.serviceWorker?.register('../sw.js').catch(() => {});
