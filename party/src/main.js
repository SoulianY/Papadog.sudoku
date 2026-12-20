// 빨초파 파티: screens (title, practice list, rules), the stage flow (briefing → ready → play → result),
// the three big buttons, pause and the arcade run.
import { GAMES, ORDER, PRACTICE } from './games/index.js';
import { VIEWS } from './views/index.js';
import { HEARTS, newRun, record, stageOf } from './arcade.js';
import { rng } from './rand.js';
import { bounceFilter } from './input-filter.js';
import { CHECK, CROSS, HEART, ICONS, THUMB, segFrame, segKind, SEG_ON } from './art.js';
import { friend, hero, heroMic } from './chars.js';
import { allowBuzz, buzz, play as sound, soundOn, toggleSound, unlock } from './sound.js';
import { EASE, burst, countUp, el } from './views/fx.js';
import { panels } from './views/panels.js';
import { scene } from './views/scene.js';

const $ = (s) => document.querySelector(s);
const app = $('#app'), stage = $('.stage'), filmBox = $('.film'), film = $('.reel'), banner = $('.banner'), overlay = $('.overlay'), pz = $('.pz');
const lcd = $('.lcd'), roundBox = $('.round'), totalBox = $('.total');
const keys = [...document.querySelectorAll('.key')];
const DEBUG = new URLSearchParams(location.search).has('debug');
const COLOR = [['RED', '빨강'], ['GREEN', '초록'], ['BLUE', '파랑']];
const tx = (text) => `data-t="${text}"`; // two-layer comic lettering (class tx)
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const pad2 = (n) => String(n).padStart(2, '0');

// ── Pause-aware clock: app time stops while paused; game time = app time − play start. ──
const clock = {
  paused: false, offset: 0, at: 0,
  now(ts = performance.now()) { return ((this.paused ? this.at : ts) - this.offset) / 1000; },
  pause() { if (!this.paused) { this.paused = true; this.at = performance.now(); } },
  resume() { if (this.paused) { this.offset += performance.now() - this.at; this.paused = false; } },
};

// ── Records (localStorage `party-best`): a broken or blocked value reads as no record. ──
function readBest() {
  try {
    const b = JSON.parse(localStorage.getItem('party-best'));
    return Number.isFinite(b?.score) && b.score > 0 ? b : null;
  } catch { return null; }
}
function saveBest(score, stages) {
  const best = readBest();
  if (score <= 0 || (best && best.score >= score)) return false;
  const d = new Date();
  try { localStorage.setItem('party-best', JSON.stringify({ score, stages, at: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}` })); } catch { return false; }
  return true;
}

// ── The three big buttons ──
// def: { label, icon, cap, off, wait, locked (0–1), stiff }
// Menu pads act on pointerup when the same finger (pointerId) that went down on a button lifts over that button
// (GDD §5.2). armedAt: a finger that went down before the pad was set (game over lock, pause, a new screen)
// never presses it (GDD §3.6).
let padMode = 'menu', padHandler = null, armedAt = 0;
function setPad(defs, handler, mode = 'menu') {
  padMode = mode;
  padHandler = handler;
  armedAt = performance.now();
  defs.forEach((d, i) => drawKey(i, d ?? { off: true }));
}
function drawKey(i, d) {
  const k = keys[i];
  const sig = JSON.stringify([d.label, d.icon, d.cap, d.off, d.wait, d.stiff, !!d.locked]);
  if (k.dataset.sig !== sig) {
    k.dataset.sig = sig;
    k.querySelector('.ico').innerHTML = d.off || !d.icon ? '' : ICONS[d.icon];
    const cap = d.off ? '' : d.locked ? '잠김' : d.stiff ? '경직' : d.cap ?? (i === 1 ? 'PUSH!' : 'TAP!');
    k.querySelector('.cap').textContent = cap;
    k.querySelector('.cap').dataset.t = cap;
    // The mock-up labels each button by its colour; what it does shows on the dome icon and the card tab.
    k.querySelector('.lab').innerHTML = `<b>${COLOR[i][0]}</b> / ${COLOR[i][1]}`;
    k.setAttribute('aria-label', d.off ? COLOR[i][1] : `${COLOR[i][1]} ${d.label ?? ''}`);
    k.classList.toggle('off', !!d.off);
    k.classList.toggle('primary', i === 1 && !d.off && !d.wait);
    k.classList.toggle('wait', !!d.wait && !d.off);
    k.classList.toggle('stiff', !!d.stiff);
    k.classList.toggle('locked', !!d.locked);
    if (d.off || d.wait) k.classList.remove('down'); // off and waiting buttons show no press look (UX §3.3)
  }
  if (d.locked) k.style.setProperty('--lock', d.locked);
}
const bounce = bounceFilter();
const live = (k) => !k.classList.contains('off') && !k.classList.contains('wait');
// Press look: the dome squashes and a ring ripples out (WAAPI, so a quick repeat restarts it without a layout);
// the button stays down from the press until its finger or key lifts (GDD §5.1).
const POP_DOME = [{ transform: 'translateY(4px) scale(.93, .88)', easing: 'ease-out' }, { transform: 'translateY(-1px) scale(1.05, 1.04)', offset: 0.45, easing: 'ease-out' }, { transform: 'none' }];
const POP_RIP = [{ opacity: 0.95, transform: 'scale(.84)', easing: 'ease-out' }, { opacity: 0, transform: 'scale(1.34)' }];
function keyDown(i, ts) {
  const k = keys[i];
  if (!live(k)) return; // off or waiting: no press look, no sound (UX §2.3 대기)
  k.classList.add('down');
  k.dome.animate(POP_DOME, 300);
  k.rip.animate(POP_RIP, 380);
  if (padMode === 'game') padHandler?.(i, ts);
}
const fingers = new Map(); // pointerId → { i, at }: the button it went down on, and when
const held = new Map(); // key code → button, while the key is down
function release(i) {
  if (![...fingers.values()].some((f) => f.i === i) && ![...held.values()].includes(i)) keys[i].classList.remove('down');
}
keys.forEach((k, i) => {
  k.dome = k.querySelector('.dome');
  k.rip = k.querySelector('.rip');
  k.addEventListener('pointerdown', (e) => { e.preventDefault(); fingers.set(e.pointerId, { i, at: e.timeStamp }); keyDown(i, e.timeStamp); });
});
// Up and cancel are taken on the window: a touch keeps sending to the button it went down on, a mouse to what is
// under it, so where the finger lifts is looked up here.
function lift(e, up) {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  fingers.delete(e.pointerId);
  release(f.i);
  if (!up) return;
  unlock();
  const k = keys[f.i];
  if (padMode === 'menu' && f.at >= armedAt && live(k) && !steps && document.elementFromPoint(e.clientX, e.clientY)?.closest('.key') === k) padHandler?.(f.i);
}
addEventListener('pointerup', (e) => lift(e, true));
addEventListener('pointercancel', (e) => lift(e, false));
$('.pad').addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
for (const ev of ['contextmenu', 'selectstart']) app.addEventListener(ev, (e) => e.preventDefault());

const KEYMAP = { KeyA: 0, ArrowLeft: 0, KeyS: 1, ArrowDown: 1, KeyD: 2, ArrowRight: 2 };
function keyPress(i, e) {
  held.set(e.code, i);
  const menu = padMode === 'menu' && live(keys[i]);
  keyDown(i, e.timeStamp);
  if (menu && !steps) padHandler?.(i);
}
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  unlock();
  if (e.code === 'Escape') return pause();
  if (e.code in KEYMAP) {
    e.preventDefault();
    keyPress(KEYMAP[e.code], e);
  }
  if (e.code === 'Space' || e.code === 'Enter') {
    const k = keys.indexOf(document.activeElement);
    // Title, list, rules, and [그만하기] on the pause card: the focused control's own Enter/Space.
    if ((!R && k < 0) || document.activeElement === pz.querySelector('.quit')) return;
    // A focused big button presses itself; otherwise during a run Space/Enter only mean the primary button
    // and never reach a focused [II] or speaker (GDD §5.3).
    e.preventDefault();
    if (padMode !== 'menu') return;
    if (k >= 0 && live(keys[k])) keyPress(k, e); else primary?.();
  }
});
addEventListener('keyup', (e) => {
  if (!held.has(e.code)) return;
  const i = held.get(e.code);
  held.delete(e.code);
  release(i);
});
addEventListener('blur', () => { held.clear(); fingers.clear(); keys.forEach((k, i) => release(i)); });
let primary = null; // Space/Enter: [계속] on pause, [다시 하기] on game over once unlocked (GDD §5.3)

// ── Frame pieces ──
function setBanner(title, sub, cls = '') {
  banner.className = 'banner ' + cls;
  const h1 = banner.querySelector('h1'), p = banner.querySelector('p');
  h1.className = 'tx'; h1.textContent = title; h1.dataset.t = title;
  const st = sub ? `(${sub})` : '';
  p.className = 'tx'; p.textContent = st; p.dataset.t = st;
}
const goal = $('.goalchip');
let goalSig = '';
function setGoal(text, state = '') {
  if (goalSig === text + '|' + state) return;
  goalSig = text + '|' + state;
  goal.innerHTML = text;
  goal.className = 'goalchip ' + state;
}
// 7-segment LCD: rebuilt only when the shape changes (digits ↔ dot ↔ slash); otherwise segments relit in place.
const lcdNum = lcd.querySelector('.num');
let lcdShape = null, lcdChars = [];
function lcdSet(text) {
  const t = String(text).replace(/,/g, '').toUpperCase().replace(/S$/, 's');
  const shape = [...t].map(segKind).join('');
  if (shape !== lcdShape) { lcdShape = shape; lcdNum.innerHTML = segFrame(shape); lcdChars = []; }
  [...t].forEach((ch, i) => {
    if (lcdChars[i] === ch) return;
    lcdChars[i] = ch;
    const g = lcdNum.querySelector(`g[data-i="${i}"]`);
    if (!g) return;
    const on = SEG_ON[ch] ?? '';
    for (const pg of g.children) pg.setAttribute('class', on.includes(pg.dataset.s) ? 'on' : 'of');
  });
}
const topCache = {};
const put = (key, node, prop, v) => { if (topCache[key] !== v) { topCache[key] = v; node[prop] = v; } };
function setTop({ lcdLabel = 'TIME', lcdText = '--.--', hot = false, round = '', roundLabel = 'ROUND', total = null, hearts = null }) {
  put('ll', lcd.querySelector('.lab'), 'textContent', lcdLabel);
  if (topCache.lt !== lcdText) { topCache.lt = lcdText; lcdSet(lcdText); }
  if (topCache.hot !== hot) { topCache.hot = hot; lcd.classList.toggle('hot', hot); }
  put('rl', roundBox.querySelector('.lab'), 'textContent', roundLabel);
  put('r', roundBox.querySelector('b'), 'innerHTML', round);
  put('t', totalBox.querySelector('b'), 'textContent', total == null ? '—' : fmt(total));
  put('h', totalBox.querySelector('.hearts'), 'innerHTML', hearts == null ? '' : Array.from({ length: HEARTS }, (_, i) => (i < hearts ? HEART : HEART.replace('class="heart"', 'class="heart lost"'))).join(''));
}
const timeText = (s) => `${Math.max(0, s).toFixed(2)}s`;

// Film strip modes: title (7 games), lap (8 stages of this lap), photo (5 films), practice (levels 1–5).
function filmTitle() {
  filmBox.className = 'film';
  film.innerHTML = [...PRACTICE, ...PRACTICE.slice(0, 2)].map((id) => `<i class="frame">${THUMB[id]()}</i>`).join('');
}
function filmLap(run, current) {
  filmBox.className = 'film';
  film.innerHTML = ORDER.map((id, i) => {
    const st = run.marks?.[i] ?? '';
    return `<i class="frame ${i === current ? 'now' : ''} ${st}">${THUMB[id]()}<em>${i + 1}</em>${st === 'pass' ? CHECK : st === 'fail' ? CROSS : ''}</i>`;
  }).join('');
}
function filmPractice(level) {
  filmBox.className = 'film';
  if (!level) { film.innerHTML = '<i class="frame lv now solo"><b>연습</b><em>PRACTICE</em></i>'; return; }
  film.innerHTML = [1, 2, 3, 4, 5].map((l) => `<i class="frame lv ${l === level ? 'now' : l < level ? 'pass' : ''}"><b>${l}</b><em>단계</em>${l < level ? CHECK : ''}</i>`).join('');
}

// Leaving a run (title, practice list): stop its timers, clear the overlays.
function leaveRun() {
  clearTimeout(R?.lockTimer);
  stopCountdown();
  R = null;
  clock.resume();
  primary = null;
  app.dataset.blink = '';
  delete app.dataset.game;
  overlay.className = 'overlay';
  overlay.innerHTML = '';
  pz.className = 'overlay pz';
  pz.innerHTML = '';
  setGoal('');
}

// ── History (UX §3.13): title (no hash) → #rules / #practice → #play ──
// Going forward pushes an entry and draws the next screen at once. Every way back in the app ([닫기], [뒤로],
// [그만하기], [처음으로]) draws where it goes at once and then steps back with history.back(), so the browser's
// back retraces the same steps: title → hub, rules and practice list → title, game over → title. While a step of
// ours is on its way (steps) the pad takes no presses, so two quick presses never step twice. Each entry keeps
// its depth from the title's entry (history.state survives a reload).
let cur = null, steps = 0; // the screen drawn: title, rules, list, play
const SCREENS = { '': 'title', '#rules': 'rules', '#practice': 'list', '#play': 'play' };
const depth = () => history.state?.depth ?? 0;
function forward(hash) { history.pushState({ depth: depth() + 1 }, '', '#' + hash); }
function step(n) { steps++; history.go(n); }
function back(draw) { draw(); step(-1); }
addEventListener('popstate', () => {
  if (steps && --steps) return; // more of our own steps are coming: act on where they end
  const want = SCREENS[location.hash] ?? 'title';
  // During a run back pauses and stays in the run: forward to the run's entry again (back again does nothing).
  if (R && R.phase !== 'over') { if (want !== 'play') { pause(); step(1); } return; }
  if (want === cur) return;
  if (want === 'play') return step(-1); // a run's entry with no run (forward after it ended): back off it
  ({ title, rules, list: practiceList })[want]();
});

// ── Title ──
function title() {
  leaveRun();
  cur = 'title';
  app.dataset.screen = 'title';
  setBanner('빨초파 파티!', 'RGB BUTTON PARTY!', 'logo');
  const best = readBest();
  setTop({ lcdLabel: 'BEST', lcdText: best ? String(best.score) : '0', roundLabel: 'GAMES', round: '07', total: null });
  stage.className = 'stage bg-title';
  stage.innerHTML = '';
  scene(stage, 'concert', { seed: 41 });
  const play = el('div', 'play', '', stage);
  el('div', 'crew', `<div class="c f0">${friend(0, 'smile', true)}</div><div class="c f2">${friend(2, 'smile', true)}</div><div class="c heroc">${heroMic()}</div>`, play);
  el('div', 'hiscore', best ? `<small>최고 점수</small><b>${fmt(best.score)}</b><small>점</small>` : '<small>세 버튼만으로 하는 미니게임 7종</small>', play);
  const pod = el('div', 'podbox', '', play);
  pod.append(document.createElement('papadog-podium'));
  pod.firstChild.setAttribute('game', 'party');
  pod.firstChild.setAttribute('href', '../friends/');
  const cards = panels(stage, [
    { tag: '연습', face: friend(0, 'smile'), label: 'GAMES', cam: `<i class="spot"></i><i class="ti">${friend(0, 'smile')}</i><b class="tl2">PRACTICE</b>` },
    { tag: 'START', face: hero('happy'), label: 'BEST', unit: ' pts', cam: `<i class="spot"></i><i class="ti">${hero('happy')}</i><b class="tl2">START!</b>` },
    { tag: '규칙', face: friend(2, 'smile'), label: 'LIFE', cam: `<i class="spot"></i><i class="ti">${friend(2, 'look')}</i><b class="tl2">RULES</b>` },
  ]);
  cards[0].set('7', null);
  cards[1].set(best ? fmt(best.score) : '0', null);
  cards[2].set('3', null);
  cards[1].state('now', true);
  filmTitle();
  setPad([
    { label: '연습', icon: 'dumbbell' },
    { label: 'START', icon: 'play', cap: 'PUSH!' },
    { label: '규칙', icon: 'book' },
  ], (i) => {
    if (i === 1) return startArcade();
    forward(i === 0 ? 'practice' : 'rules');
    (i === 0 ? practiceList : rules)();
  });
}

function practiceList() {
  leaveRun();
  cur = 'list';
  app.dataset.screen = 'list';
  setBanner('연습', 'PRACTICE', '');
  setTop({ lcdLabel: 'MODE', lcdText: 'PRAC', roundLabel: 'GAMES', round: '07' });
  stage.className = 'stage bg-list nopanels';
  stage.innerHTML = '';
  scene(stage, 'list', { seed: 5 });
  const list = el('div', 'plist', '', stage);
  for (const id of PRACTICE) {
    const G = GAMES[id];
    const row = el('button', 'prow', `<i class="th">${THUMB[id]()}</i><span><b>${G.name}${G.bonus ? ' <em>보너스</em>' : ''}</b><small>${G.cmd}</small></span><i class="uses">${[0, 1, 2].map((b) => `<u class="u${b} ${G.uses.includes(b) ? 'on' : ''}"></u>`).join('')}</i>`, list);
    row.type = 'button';
    row.addEventListener('click', () => { if (!steps) { unlock(); startPractice(id); } });
  }
  filmTitle();
  setPad([{ label: '뒤로', icon: 'back' }, { off: true }, { off: true }], () => back(title));
}

// Over the title (opened from it, or reached again with the browser's forward).
function rules() {
  if (app.dataset.screen !== 'title') title();
  cur = 'rules';
  overlay.className = 'overlay show rulesov';
  overlay.innerHTML = `<div class="card rules"><h2><span ${tx('RULES · 규칙')}>RULES · 규칙</span></h2>
    <p><span class="dots"><u class="u0 on"></u><u class="u1 on"></u><u class="u2 on"></u></span><i><b>버튼 세 개</b> 아래 빨·초·파 버튼만 눌러요. 게임마다 쓰는 버튼이 깜빡여요.</i></p>
    <p><span class="chipx">${CHECK} 8/8</span><i><b>목표</b> 게임마다 목표를 채우면 통과!</i></p>
    <p><span class="hearts">${HEART}${HEART}${HEART}</span><i><b>하트</b> 목표를 못 채우면 하트 하나가 깨져요. 셋 다 깨지면 끝.</i></p>
    <p><span class="chipx">BONUS</span><i><b>보너스</b> 세 게임마다 보너스. 마구 눌러 점수를 모아요. 하트는 안 깨져요.</i></p>
    <p><span class="chipx">×1.5</span><i><b>바퀴</b> 여덟 판이 한 바퀴. 바퀴마다 빨라지고 점수가 ×1.5, ×2…로 커져요.</i></p></div>`;
  setPad([{ off: true }, { label: '닫기', icon: 'back', cap: 'OK!' }, { off: true }], () => back(title));
}

// ── A run (arcade or practice) ──
let R = null;

function startArcade() {
  if (!R) forward('play'); // [다시 하기] on game over stays on the same entry
  allowBuzz();
  R = { mode: 'arcade', run: newRun((Math.random() * 2 ** 31) >>> 0) };
  R.run.marks = [];
  cur = app.dataset.screen = 'play';
  nextStage();
}
function startPractice(id) {
  forward('play');
  allowBuzz();
  R = { mode: 'practice', id, level: 1 };
  cur = app.dataset.screen = 'play';
  nextStage();
}

let shotFrom = null, shotTo = [];

// A quick white wipe between one result and the next briefing.
function wipe() {
  const w = el('div', 'wipe', '', stage.parentElement);
  w.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 200, easing: 'ease-out' }).finished.then(() => w.remove());
}

function nextStage() {
  if (R.phase === 'result') wipe();
  let spec;
  if (R.mode === 'arcade') spec = stageOf(R.run);
  else spec = { id: R.id, level: GAMES[R.id].bonus ? 1 : R.level, mult: 1, brief: 2.5, seed: (Math.random() * 2 ** 31) >>> 0 };
  const G = GAMES[spec.id];
  const p = G.make(spec.level, rng(spec.seed));
  const g = G.create(p);
  stage.innerHTML = '';
  const ctx = {
    stage, sound,
    buzz(ms) { want = Math.max(want, ms); }, // only from view.on inside drain(), which vibrates once after the batch
    photoFilm() {
      filmBox.className = 'film films';
      film.innerHTML = '<i class="frame blank"></i>'.repeat(5);
      // Where a BEST polaroid flies from (the shutter card) and to (each film frame): measured once on the
      // first frame of the stage, never at the moment of a shot.
      requestAnimationFrame(() => { shotFrom = stage.querySelector('.pn1')?.getBoundingClientRect(); shotTo = [...film.children].map((f) => f.getBoundingClientRect()); });
    },
    addShot(e) {
      const f = film.querySelector('.frame.blank');
      if (!f) return;
      const pic = e.faces.map((ps, i) => friend(i, ps)).join('');
      const from = e.k === 'best' && shotFrom, to = shotTo[[...film.children].indexOf(f)];
      f.className = `frame shot ${e.k}`;
      f.innerHTML = `<span class="pic">${pic}</span><em>${e.k === 'best' ? 'BEST' : e.k === 'good' ? 'GOOD' : 'OOPS'}</em>`;
      if (!from || !to) return;
      // BEST: a polaroid pops up over the shutter card and flies down into its film frame.
      const pol = el('div', 'polaroid', `<span class="pic">${pic}</span><em>BEST!</em>`, document.body);
      const x0 = from.left + from.width / 2, y0 = from.top + from.height * 0.3;
      pol.style.left = x0 + 'px'; pol.style.top = y0 + 'px';
      const dx = to.left + to.width / 2 - x0, dy = to.top + to.height / 2 - y0;
      pol.animate([
        { transform: 'translate(-50%, -50%) scale(.5) rotate(-10deg)', opacity: 0 },
        { transform: 'translate(-50%, -95%) scale(1.15) rotate(5deg)', opacity: 1, offset: 0.25 },
        { transform: 'translate(-50%, -95%) scale(1.08) rotate(4deg)', opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.3) rotate(0deg)`, opacity: 0.85 },
      ], { duration: 900, easing: 'cubic-bezier(.45, 0, .3, 1)' }).finished.then(() => pol.remove());
    },
  };
  const view = VIEWS[spec.id].mount(ctx, g);
  if (spec.id !== 'photo') R.mode === 'arcade' ? filmLap(R.run, spec.slot) : filmPractice(G.bonus ? 0 : spec.level);
  app.dataset.game = spec.id;
  setBanner(G.name, G.en, G.bonus ? 'bonus' : '');
  Object.assign(R, { spec, G, g, view, playStart: 0, lastProg: 0, lastTick: 99, minusUntil: 0 });
  brief();
  showGoal();
  showTop(0);
  view.draw(-0.001);
}

// Briefing (also where a run paused during briefing or READY starts again, UX §3.10).
function brief() {
  R.phase = 'brief';
  R.briefOut = false;
  R.until = clock.now() + R.spec.brief;
  briefCard();
  setPad(R.view.pad(0).map((d) => ({ ...d, wait: !d.off })), press, 'game');
  app.dataset.blink = R.spec.id;
}

function briefCard() {
  const { G, g } = R;
  const goalText = G.bonus ? '마구 눌러 점수 모으기' : `목표 <b>${g.p.goal}</b>${G.unit}`;
  // A short looping demo of the game's input rhythm: three mini buttons light the way the real ones are pressed.
  let demo = `<i class="demo-art">${THUMB[G.id]()}</i><i class="demo-keys dk-${G.id}"><u class="u0"></u><u class="u1"></u><u class="u2"></u></i>`;
  if (G.id === 'photo') demo = `<i class="demo-photo">${[0, 1, 2].map((f) => `<span class="d${f}"><b class="a">${friend(f, 'look')}</b><b class="b">${friend(f, 'smile')}</b></span>`).join('')}</i>`;
  overlay.className = 'overlay show brief';
  const head = R.mode === 'arcade' ? `STAGE ${R.spec.slot + 1}/8` : G.bonus ? 'PRACTICE' : `PRACTICE LV ${R.spec.level}`;
  overlay.innerHTML = `<div class="briefcard"><p class="ribbon"><span ${tx(head)}>${head}</span></p>${demo}<p class="cmd tx" ${tx(G.cmd)}>${G.cmd}</p><p class="goaltext">${goalText}</p>${R.mode === 'arcade' ? `<p class="lapline">${R.spec.lap}바퀴 · ${R.spec.slot + 1}/8${R.spec.mult > 1 ? ` · 점수 ×${R.spec.mult}` : ''}</p>` : `<p class="lapline">${G.bonus ? '연습' : `연습 · 단계 ${R.spec.level}/5`}</p>`}<div class="briefbar"><i style="animation-duration:${R.spec.brief}s"></i></div></div>`;
}

function showGoal() {
  const { G, g, view } = R;
  const n = view.prog();
  if (G.id === 'dig') return setGoal(`DEPTH <b>${n}</b> · ${fmt(n * 10)}점`);
  const goalN = g.p.goal;
  const done = n >= goalN;
  if (n < R.lastProg) R.minusUntil = clock.now() + 0.4; // the red chip stays long enough to be seen
  const minus = clock.now() < R.minusUntil;
  R.lastProg = n;
  setGoal(`${G.prog} <b>${fmt(n)}</b>/${fmt(goalN)}${G.unit === '점' ? '' : G.unit}${done ? ' ' + CHECK : ''}`, (done ? 'done' : '') + (minus ? ' drop' : ''));
}

function showTop(t) {
  const { G, g, view, spec } = R;
  const L = view.lcd(Math.max(0, t));
  const lcdText = L.text ?? timeText(R.phase === 'brief' || R.phase === 'ready' ? g.p.T : L.time);
  const hot = L.time != null && R.phase === 'play' && L.time <= 3 && L.time > 0;
  if (R.mode === 'arcade') {
    setTop({ lcdLabel: L.label ?? 'TIME', lcdText, hot, roundLabel: `LAP ${spec.lap}${spec.mult > 1 ? ` ×${spec.mult}` : ''}`, round: `${pad2(spec.slot + 1)}<small>/08</small>`, total: R.run.total, hearts: R.run.hearts });
  } else {
    setTop({ lcdLabel: L.label ?? 'TIME', lcdText, hot, roundLabel: 'PRACTICE', round: G.bonus ? '—' : `${pad2(spec.level)}<small>/05</small>`, total: null });
  }
  if (hot) {
    const sec = Math.ceil(L.time);
    if (sec !== R.lastTick) { R.lastTick = sec; sound('tick'); }
  }
}

// A press from the pad during a stage (only reaches here when the button is live, keyDown).
function press(i, ts) {
  if (!R || clock.paused || R.phase !== 'play') return;
  const at = clock.now(ts);
  if (!bounce(i, at)) return;
  const t = at - R.playStart, { g } = R;
  g.advance(t);
  const from = g.ev.length;
  g.press(i, t);
  // Flowing play says 톡; a blocked press (bubble stiff, fruit lane locked) says 툭 (GDD §4.1).
  sound(g.ev.some((e, k) => k >= from && e.k === 'blocked') ? 'thud' : 'tap');
  drain(t, 20);
}

// Events go to the view; it may ask for a vibration (ctx.buzz). One vibration is chosen after the whole batch,
// so a costly failure (60 ms) is not swallowed by the press's own 20 ms (GDD §5.5, 30 ms gap).
let want = 0;
function drain(t, press = 0) {
  const { g, view } = R;
  want = press;
  while (g.ev.length) view.on(g.ev.shift(), t);
  if (want) buzz(want);
  showGoal();
}

function tick() {
  requestAnimationFrame(tick);
  if (!R || clock.paused || R.phase === 'over') return;
  const now = clock.now();
  const { g, view } = R;
  if (R.phase === 'brief' && now >= R.until - 0.15 && !R.briefOut) {
    // Briefing card leaves: scale down and fade (0.15 s), then READY zooms in.
    R.briefOut = true;
    overlay.firstElementChild?.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.82)', opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' });
  }
  if (R.phase === 'brief' && now >= R.until) {
    R.phase = 'ready';
    R.until = now + 0.6;
    R.go = false;
    overlay.className = 'overlay show ready';
    overlay.innerHTML = '<div class="readyword tx" data-t="READY?">READY?</div>';
    sound('ready');
    app.dataset.blink = '';
  } else if (R.phase === 'ready') {
    if (now >= R.until - 0.2 && !R.go) {
      R.go = true;
      overlay.innerHTML = '<div class="readyword tx go" data-t="GO!">GO!</div>'; sound('go');
      // The buttons the game uses light up on GO! with a pop, so they are ready the moment play starts.
      R.view.pad(0).forEach((d, i) => {
        drawKey(i, d);
        if (!d.off && !d.wait) keys[i].animate([{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.12)', filter: 'brightness(1.5)', offset: 0.35 }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 260, easing: EASE });
      });
    }
    if (now >= R.until) {
      R.phase = 'play';
      R.playStart = R.until;
      overlay.className = 'overlay';
      overlay.innerHTML = '';
    }
  }
  if (R.phase === 'play') {
    const t = now - R.playStart;
    g.advance(t);
    drain(t);
    view.draw(t);
    view.pad(t).forEach((d, i) => drawKey(i, d));
    showTop(t);
    if (g.over(t)) finishStage(t);
  } else if (R.phase === 'brief' || R.phase === 'ready') {
    showTop(0);
  } else if (R.phase === 'result') {
    // The heart breaks 0.35 s into a failed result, on the result clock (a pause or quitting holds or drops it).
    if (R.heartAt && now >= R.heartAt) { R.heartAt = 0; sound('heart'); buzz(60); }
    if (now >= R.until) afterResult();
  }
}
requestAnimationFrame(tick);

function finishStage(t) {
  const { G, g, view } = R;
  const res = g.result();
  R.phase = 'result';
  R.until = clock.now() + 1.5;
  setPad(view.pad(t).map((d) => ({ ...d, wait: true })), null, 'game');
  let stamp, line, cls;
  if (R.mode === 'arcade') {
    const slot = R.spec.slot;
    const rec = record(R.run, res);
    R.rec = rec;
    R.run.marks[slot] = res.pass === false ? 'fail' : 'pass';
    if (G.bonus) { stamp = 'BONUS!'; cls = 'bonus'; sound('bonus'); }
    else if (res.pass) { stamp = 'CLEAR!'; cls = 'clear'; sound('clear'); }
    else { stamp = 'FAIL...'; cls = 'fail'; sound('fail'); R.heartAt = clock.now() + 0.35; }
    line = `<b class="cu" data-to="${rec.gained}">+0</b>${rec.mult > 1 ? `<small>${fmt(rec.raw)} × ${rec.mult}</small>` : ''}`;
    filmLap(R.run, slot);
  } else {
    R.rec = res;
    // Practice: the next step first, then the plain score, never recorded (UX §3.12).
    const pts = `<small>${fmt(res.score)}점 · 기록 안 함</small>`;
    const next = R.level + 1;
    if (G.bonus) { stamp = 'BONUS!'; cls = 'bonus'; line = `<b>${fmt(res.score)}점</b><small>연습 · 기록 안 함</small>`; sound('bonus'); }
    else if (res.pass) { cls = 'clear'; stamp = 'CLEAR!'; line = (R.level < 5 ? `<small>통과! 단계 ${next}${next === 3 ? '으로' : '로'}</small>` : '<small>단계 5 통과! 한 번 더</small>') + pts; sound('clear'); }
    else { cls = 'fail'; stamp = 'FAIL...'; line = `<small>다시 단계 ${R.level}</small>${pts}`; sound('fail'); }
  }
  const dbg = DEBUG ? `<p class="debug">${debugLine(G.id, g)}</p>` : '';
  // Clear what the play left on screen (judgement words, sound words, TIME!, −1) so the stamp stands alone.
  stage.querySelectorAll('.word, .sfx, .minus, .mark, .pw').forEach((e) => (e.classList.contains('mark') ? (e.className = 'mark', e.textContent = '') : e.remove()));
  overlay.className = 'overlay show result';
  overlay.innerHTML = `<div class="stamp ${cls}">${cls === 'fail' ? '' : '<i class="rays"></i>'}<strong class="tx" ${tx(stamp)}>${stamp}</strong><p>${line}</p>${R.mode === 'arcade' && res.pass === false ? `<p class="heartlost">${HEART} −1</p>` : ''}${dbg}</div>`;
  const cu = overlay.querySelector('.cu');
  if (cu) countUp(cu, +cu.dataset.to, 550, '+');
  if (cls !== 'fail') burst(overlay, 50, 44, cls === 'bonus' ? '#ffe14a' : '#8dff6a', 14, true);
  showTop(t);
}

function debugLine(id, g) {
  const avg = (a) => (a.length ? Math.round((a.reduce((s, x) => s + x, 0) / a.length) * 1000) : 0);
  const sign = (x) => (x >= 0 ? '+' : '') + x;
  if (id === 'bubble') return `평균 오차 ${sign(avg(g.errs))}ms (n=${g.errs.length}) · 두 손 차이 평균 ${avg(g.diffs.map(Math.abs))}ms · 한쪽만 ${g.one}번`;
  if (id === 'photo') return `셔터 오차(셋째 웃음 기준) ${sign(avg(g.errs))}ms (n=${g.errs.length})`;
  if (id === 'fruit') return `평균 오차 ${sign(avg(g.errs))}ms (n=${g.errs.length})`;
  return '';
}

function afterResult() {
  if (R.mode === 'arcade') {
    if (R.rec.over) return gameOver();
    return nextStage();
  }
  if (!GAMES[R.id].bonus && R.rec.pass) R.level = Math.min(5, R.level + 1);
  nextStage();
}

// ── Game over: 1.0 s input lock so a mashing finger does not start a new run before the total is seen. ──
const OVER_PAD = [{ label: '처음으로', icon: 'home', cap: 'HOME!' }, { label: '다시 하기', icon: 'retry', cap: 'RETRY!' }, { off: true }];
const overPick = (i) => (i === 1 ? startArcade() : quit());
function gameOver() {
  const run = R.run;
  R.phase = 'over';
  const isNew = saveBest(run.total, run.cleared);
  const where = `${run.lap}바퀴 ${run.slot}번째 · ${GAMES[ORDER[run.slot - 1]].name}`; // a heart is never lost on slot 8 (bonus)
  overlay.className = 'overlay show over';
  overlay.innerHTML = `<div class="card overcard"><h2><span ${tx('GAME OVER')}>GAME OVER</span></h2><p class="ovlab">판 끝 · TOTAL</p><p class="ovscore tx" ${tx(fmt(run.total))}>${fmt(run.total)}</p>${isNew ? '<p class="newrec">NEW RECORD! 최고 기록</p>' : ''}
    <dl><dt>도달</dt><dd>${where}</dd><dt>통과한 스테이지</dt><dd>${run.cleared}개</dd><dt>최고 점수</dt><dd>${fmt(readBest()?.score ?? run.total)}점</dd></dl></div>`;
  countUp(overlay.querySelector('.ovscore'), run.total, 900);
  sound(isNew ? 'bonus' : 'fail');
  lockOver();
}
// Also called when the app is hidden or turned during the lock: the lock starts again (UX §3.10).
function lockOver() {
  primary = null;
  setPad(OVER_PAD.map((d) => ({ ...d, wait: !d.off })), overPick);
  clearTimeout(R.lockTimer);
  R.locked = true;
  R.lockTimer = setTimeout(() => {
    R.locked = false;
    setPad(OVER_PAD, overPick);
    keys[1].classList.add('breathe');
    setTimeout(() => keys[1].classList.remove('breathe'), 700);
    primary = startArcade;
  }, 1000);
}

// ── Pause: the game clock stops and the screen stays; [계속] → 3·2·1 → on from the same moment (GDD §5.7). ──
// [II], Esc and back show the pause card in a result too; [계속] then runs out the result's time left, no 3·2·1.
// The pause card and 3·2·1 sit on their own layer (pz) over whatever the stage overlay was showing.
let countdown = null;
function stopCountdown() { clearInterval(countdown); countdown = null; }
function pause() {
  if (!R) return;
  if (R.phase === 'over') { if (R.locked) lockOver(); return; }
  if (countdown) stopCountdown(); // paused again during 3·2·1: back to the pause card, 3·2·1 starts over
  else if (clock.paused && !R.held) return;
  R.held = false;
  clock.pause();
  app.dataset.blink = ''; // paused in the briefing: the pause pad does not blink (the briefing starts again on 계속)
  pz.className = 'overlay pz show pause';
  pz.innerHTML = `<div class="card pausecard"><h2><span ${tx('PAUSE')}>PAUSE</span></h2><p>${pauseWhere()}</p></div><button class="quit" type="button">그만하기 <small>${R.mode === 'arcade' ? '· 점수 기록 안 함' : '· 연습 목록으로'}</small></button>`;
  pz.querySelector('.quit').addEventListener('click', quit);
  setPad([{ off: true }, { label: '계속', icon: 'play', cap: 'GO!' }, { off: true }], resume);
  primary = resume;
}
// Where the run stands: lap (or practice level), game, and time left (마음 시계: the try).
function pauseWhere() {
  const { G, spec, view } = R;
  const head = R.mode === 'arcade' ? `${spec.lap}바퀴` : G.bonus ? '연습' : `연습 · 단계 ${spec.level}`;
  if (R.phase !== 'play') return `${head} · ${G.name}`;
  const L = view.lcd(clock.now() - R.playStart);
  return `${head} · ${G.name} · ${L.text ? `시도 ${L.text}` : `남은 ${L.time.toFixed(1)}초`}`;
}
function resume() {
  if (!R || !clock.paused || countdown) return;
  primary = null;
  if (R.phase !== 'play') {
    // Paused before play: straight back to the start of the briefing; in a result: its time left. No 3·2·1 (UX §3.10).
    pz.className = 'overlay pz';
    pz.innerHTML = '';
    clock.resume();
    if (R.phase === 'result') return setPad(R.view.pad(clock.now() - R.playStart).map((d) => ({ ...d, wait: true })), null, 'game');
    return brief();
  }
  let n = 3;
  const show = () => { pz.innerHTML = `<div class="readyword tx" data-t="${n}">${n}</div>`; sound('ready'); };
  pz.className = 'overlay pz show count';
  show();
  setPad([{ off: true }, { off: true }, { off: true }], null, 'game');
  countdown = setInterval(() => {
    if (--n > 0) return show();
    stopCountdown();
    pz.className = 'overlay pz';
    pz.innerHTML = '';
    clock.resume();
    const t = clock.now() - R.playStart;
    R.g.voidTry?.(t); // 마음 시계: a try paused while hidden starts again with a new target (buttons wait, so first)
    setPad(R.view.pad(t), press, 'game');
  }, 500);
}

$('.pause').addEventListener('click', () => pause());
const sndBtn = $('.snd');
function drawSnd(on) {
  sndBtn.classList.toggle('muted', !on);
  sndBtn.setAttribute('aria-pressed', String(on));
  sndBtn.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기');
}
drawSnd(soundOn());
sndBtn.addEventListener('click', () => { unlock(); drawSnd(toggleSound()); });
// Hidden or turned: the run pauses, except a result, where only its clock stops and it runs out its time left
// once the app is back (R.held, no pause card; UX §3.10).
const landscape = matchMedia('(orientation: landscape) and (pointer: coarse)');
function away() {
  if (R?.held) return; // already held (hidden and turned in either order): still only the result clock stops
  if (R?.phase === 'result' && !clock.paused) { clock.pause(); R.held = true; } else pause();
}
function comeBack() {
  if (R?.held && !document.hidden && !landscape.matches) { R.held = false; clock.resume(); }
}
document.addEventListener('visibilitychange', () => (document.hidden ? away() : comeBack()));
landscape.addEventListener('change', () => (landscape.matches ? away() : comeBack()));
// [그만하기], [처음으로]: the arcade goes to the title, practice to its list (UX §3.7 Z3).
function quit() {
  if (steps) return; // a step of ours is on its way: [그만하기] waits like the pad does
  back(R.mode === 'practice' ? practiceList : title);
}

// A reload on an entry of ours steps back to the title's entry (the entries after it stay for forward); a link
// with a hash starts at the title on an entry of its own. Either way one back from the title leaves the app.
title();
if (location.hash) {
  if (depth()) step(-depth());
  else history.replaceState(null, '', location.pathname + location.search);
}
