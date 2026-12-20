// 빨초파 파티 end to end: `npm run test:party` (no emulator needed).
// Serves the repo as GitHub Pages does (under /Papadog.sudoku/), opens headless Chromium with phone
// devices and checks: the seven practice games from briefing to result, the arcade to game over and its
// record (`party-best`, nothing for 0 points), pause/resume in every situation, the sound switch kept
// over a reload (`party-sound`), keyboard input, broken or blocked localStorage, no looping animation
// while 마음 시계 hides its digits, no puzzle clue shown during briefing, the layout at three sizes, menus
// by touch taps (a finger already down never presses), the back button's path, and the vibrations; then edge
// cases: a result hidden and turned in any order, reloads and forward onto an ended run, two fingers, sliding off
// and cancelled touches, presses right after a screen change, 4× CPU slowdown, the held press look, flash();
// then: in-app back/close mixed with the browser's back (input never left locked), reloads then one back, cancelled
// fingers and blur, a result hidden many times, and [다시 하기] repeated before going back.
// Exit code 1 when anything fails. Screenshots go to $PARTY_SHOTS (default: <tmp>/party-e2e-shots).
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { extname, join, normalize } from 'node:path';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('/opt/node22/lib/node_modules/playwright'); } catch { pw = require('playwright'); }
const { chromium, devices } = pw;

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SHOTS = process.env.PARTY_SHOTS ?? join(tmpdir(), 'party-e2e-shots');
const ONLY = process.env.PARTY_ONLY ? new RegExp(process.env.PARTY_ONLY) : null; // run some tasks only
const CONCURRENCY = +(process.env.PARTY_JOBS ?? 6);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const log = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}s`, ...a);

// ── Results by area (the numbers in the task list) ──
const AREAS = {
  1: '연습 7종 브리핑→플레이→결과', 2: '아케이드·게임 오버·기록', 3: '일시정지·재개', 4: '소리 설정 유지', 5: '키보드 입력',
  6: '깨진/막힌 localStorage', 7: '마음 시계 가림 중 반복 애니메이션 없음', 8: '브리핑 중 문제 숨김', 9: '세 크기 콘솔 오류·겹침·잘림',
  10: '터치 탭 메뉴 조작', 11: '뒤로 가기 경로', 12: '진동',
  13: '결과 중 회전·가림 조합', 14: '화면 경계 뒤로·새로고침', 15: '멀티 터치·밀어 떼기·취소', 16: '화면 전환 직후 연타', 17: 'CPU 4배 감속',
  18: '눌림 그림·효과 재시작·하트 소리',
  19: '앱 안 뒤로·닫기 연타 뒤 입력 잠김', 20: '새로고침 뒤 뒤로 한 번에 앱 밖', 21: '손가락 취소·창 blur 뒤 눌림 그림',
  22: '결과 중 가림 반복과 남은 시간', 23: '[다시 하기] 반복 뒤 뒤로 기록',
};
const results = Object.fromEntries(Object.keys(AREAS).map((k) => [k, { pass: 0, fail: [] }]));
function check(area, ok, what) {
  if (ok) results[area].pass++;
  else { results[area].fail.push(what); log(`  ✗ [${area}] ${what}`); }
  return ok;
}

// ── Static server ──
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!path.startsWith('/Papadog.sudoku/')) return res.writeHead(404).end();
  path = normalize(path.slice('/Papadog.sudoku/'.length));
  if (path.startsWith('..')) return res.writeHead(403).end();
  if (path === '.' || path === '' || path.endsWith('/')) path = join(path, 'index.html');
  try {
    const body = await readFile(join(ROOT, path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const URL0 = `http://localhost:${server.address().port}/Papadog.sudoku/party/`;
await mkdir(SHOTS, { recursive: true });
const browser = await chromium.launch();

const SIZES = {
  'iPhone 13': { ...devices['iPhone 13'] },
  'Galaxy S9+': { ...devices['Galaxy S9+'] },
  '320x560': { ...devices['Galaxy S9+'], viewport: { width: 320, height: 560 }, screen: { width: 320, height: 560 } },
};

// Page helpers installed before the game (phase reading, clue checks).
const HELPERS = () => {
  window.__phase = () => {
    const z = document.querySelector('.pz'), o = document.querySelector('.arena > .overlay:not(.pz)'), a = document.querySelector('#app');
    if (!z || !o || !a) return 'loading';
    if (z.classList.contains('pause')) return 'pause';
    if (z.classList.contains('count')) return 'count';
    if (a.dataset.screen !== 'play') return o.classList.contains('rulesov') ? 'rules' : a.dataset.screen;
    for (const c of ['brief', 'ready', 'result', 'over']) if (o.classList.contains(c)) return c;
    return 'play';
  };
  window.__keys = () => [...document.querySelectorAll('.key')].map((k) => ({
    off: k.classList.contains('off'), wait: k.classList.contains('wait'), locked: k.classList.contains('locked'),
    down: k.classList.contains('down'), label: k.getAttribute('aria-label'), cap: k.querySelector('.cap').textContent,
  }));
  // What would give a game's answer away before play (UX §3.4, views/*.js): the order and the host's hand
  // (가위바위보), the target (마음 시계), falling items (과일·비눗방울), a smile or turning friend (단체 사진).
  window.__leak = (id) => {
    const s = document.querySelector('.stage'), out = [];
    if (id === 'rps') {
      const o = s.querySelector('.order b')?.textContent;
      if (o !== '?') out.push(`명령이 보임(${o})`);
      if (s.querySelector('.handslot')?.innerHTML.trim()) out.push('진행자 손이 보임');
    }
    if (id === 'clock') {
      const t = s.querySelector('.target b')?.textContent ?? '';
      if (!t.startsWith('?')) out.push(`목표 시간이 보임(${t})`);
    }
    if (id === 'fruit' || id === 'bubble') {
      const vis = [...s.querySelectorAll('.item')].filter((e) => e.style.display !== 'none');
      if (vis.length) out.push(`떨어지는 물체 ${vis.length}개가 보임`);
    }
    if (id === 'photo') {
      s.querySelectorAll('.friends .seat').forEach((seat, f) => {
        const k = [...seat.children].findIndex((c) => c.classList.contains('on'));
        if (k === 0 || k === 1) out.push(`친구 ${f}가 웃음/돌아보는 중`);
      });
    }
    return out;
  };
  window.__loops = () => document.getAnimations()
    .filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity)
    .map((a) => `${a.animationName ?? a.id ?? 'waapi'}@${a.effect?.target?.className?.baseVal ?? a.effect?.target?.className ?? a.effect?.target?.tagName}`);
};

// Records navigator.vibrate calls (GDD §5.5) instead of vibrating.
const VIB = () => {
  window.__vib = [];
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (ms) => { window.__vib.push(ms); return true; } });
};
const vib = (page) => page.evaluate(() => window.__vib);

const IGNORE = /gstatic|googleapis|jsdelivr|firebase|ERR_FAILED|ERR_BLOCKED|Failed to load resource|net::ERR/i;
const pages = [];
async function open(size = 'iPhone 13', { init = null, query = '' } = {}) {
  const ctx = await browser.newContext({ ...SIZES[size] });
  await ctx.route(/gstatic|googleapis|jsdelivr/, (r) => r.abort());
  await ctx.addInitScript(HELPERS);
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.errors = [];
  page.size = size;
  page.on('pageerror', (e) => page.errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !IGNORE.test(m.text())) page.errors.push(`console: ${m.text()}`); });
  await page.goto(URL0 + query);
  await page.waitForFunction(() => window.__phase() === 'title');
  pages.push(page);
  return page;
}
const phase = (page) => page.evaluate(() => window.__phase());
async function waitPhase(page, want, timeout = 30000) {
  const list = [].concat(want);
  try {
    await page.waitForFunction((l) => l.includes(window.__phase()), list, { timeout, polling: 'raf' });
  } catch {
    throw new Error(`timeout waiting for ${list.join('|')} (now ${await phase(page)})`);
  }
}
const text = (page, sel) => page.evaluate((s) => document.querySelector(s)?.textContent ?? null, sel);
const keys = (page) => page.evaluate(() => window.__keys());
const shot = (page, name) => page.screenshot({ path: join(SHOTS, `${page.size.replace(/\W+/g, '_')}-${name}.png`) });
const hide = (page, hidden) => page.evaluate((h) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
  document.dispatchEvent(new Event('visibilitychange'));
}, hidden);
// A finger put down on sel and kept there (CDP touch); returns its release.
async function touchHold(page, sel) {
  const cdp = await page.context().newCDPSession(page);
  const b = await page.locator(sel).boundingBox();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }] });
  return async () => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await cdp.detach(); };
}
const hash = (page) => page.evaluate(() => location.hash);
function noErrors(page, area, where) {
  check(area, page.errors.length === 0, `${where}: 콘솔/페이지 오류 ${page.errors.length}개 ${page.errors.slice(0, 3).join(' | ')}`);
}

const GAMES = [
  { id: 'photo', name: '단체 사진', cmd: '셋째가 웃는 박자에 찰칵!', uses: [1] },
  { id: 'rope', name: '밧줄 오르기', cmd: '번갈아 눌러 올라가!', uses: [0, 2] },
  { id: 'bubble', name: '비눗방울 짝', cmd: '같이 눌러 짝!', uses: [0, 2] },
  { id: 'rps', name: '가위바위보 명령', cmd: '명령대로 내!', uses: [0, 1, 2] },
  { id: 'fruit', name: '과일 바구니', cmd: '닿을 때 받아!', uses: [0, 1, 2] },
  { id: 'clock', name: '마음 시계', cmd: '마음속으로 세고 딱!', uses: [0, 1, 2] },
  { id: 'dig', name: '땅파기', cmd: '마구 눌러 파!', uses: [0, 1, 2], bonus: true },
];

// Title → practice list → game idx; returns at the briefing.
async function enterPractice(page, idx) {
  if ((await phase(page)) === 'title') await page.keyboard.press('KeyA');
  await waitPhase(page, 'list', 5000);
  await page.locator('.prow').nth(idx).click();
  await waitPhase(page, 'brief', 5000);
}
// Watch the briefing and READY for clues until play starts (area 8).
async function watchBriefing(page, id, label) {
  const seen = new Set();
  let samples = 0;
  while (true) {
    const ph = await phase(page);
    if (ph !== 'brief' && ph !== 'ready') break;
    for (const l of await page.evaluate((g) => window.__leak(g), id)) seen.add(`${ph}: ${l}`);
    samples++;
    await sleep(120);
  }
  check(8, seen.size === 0 && samples > 3, `${label} 브리핑 중 문제 노출: ${[...seen].join(', ') || `(표본 ${samples}개)`}`);
}
async function quitToList(page) {
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 3000);
  await page.locator('.pz .quit').click();
  await waitPhase(page, 'list', 3000);
}

// ── Layout (area 9) ──
async function layout(page, where, extra = [], { game = false } = {}) {
  const r = await page.evaluate((extra) => {
    const box = (e) => {
      if (!e) return null;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return null;
      const b = e.getBoundingClientRect();
      return b.width && b.height ? { l: b.left, t: b.top, r: b.right, b: b.bottom } : null;
    };
    const q = (s) => box(document.querySelector(s));
    const B = {
      top: q('.top'), banner: q('.banner'), arena: q('.arena'), film: q('.film'), pad: q('.pad'),
      key0: q('.key.k0'), key1: q('.key.k1'), key2: q('.key.k2'),
      lcd: q('.top .lcd'), round: q('.top .round'), tools: q('.top .tools'), total: q('.top .total'),
      goal: q('.goalchip'), h1: q('.banner h1'),
      pn0: q('.stage .pn0'), pn1: q('.stage .pn1'), pn2: q('.stage .pn2'), panels: q('.stage .panels'), stage: q('.stage'),
      card: q('.arena > .overlay:not(.pz).show > *'), pzcard: q('.pz.show .card, .pz.show .readyword'), quit: q('.pz.show .quit'),
    };
    for (const s of extra) B[s] = q(s);
    // Text cut off inside its own box (labels that must stay readable).
    const clipped = [...document.querySelectorAll('.key .lab, .key .cap, .goalchip, .banner h1, .top .lcd, .top .round b, .top .total .tp, .pn .tab, .prow b, .prow small, .briefcard .cmd, .briefcard .goaltext, .pausecard p, .pz .quit, .stamp strong, .overcard dd, .overcard .ovscore')]
      .filter((e) => box(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible')
      .map((e) => `${e.className || e.tagName}(${e.textContent.trim().slice(0, 16)})`);
    return { B, vw: innerWidth, vh: innerHeight, clipped };
  }, extra);
  const { B, vw, vh } = r;
  const bad = [];
  const inside = (a, o, tol = 1) => a.l >= o.l - tol && a.t >= o.t - tol && a.r <= o.r + tol && a.b <= o.b + tol;
  const overlap = (a, b, tol = 1) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > tol && Math.min(a.b, b.b) - Math.max(a.t, b.t) > tol;
  const VIEW = { l: 0, t: 0, r: vw, b: vh };
  for (const [k, b] of Object.entries(B)) if (b && !inside(b, VIEW)) bad.push(`${k} 화면 밖(${Math.round(b.l)},${Math.round(b.t)}–${Math.round(b.r)},${Math.round(b.b)})`);
  const groups = [['top', 'banner', 'arena', 'film', 'pad'], ['key0', 'key1', 'key2'], ['lcd', 'round', 'tools', 'total'], ['pn0', 'pn1', 'pn2'], ['pzcard', 'quit']];
  for (const g of groups) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
    const a = B[g[i]], b = B[g[j]];
    if (a && b && overlap(a, b)) bad.push(`${g[i]}↔${g[j]} 겹침`);
  }
  for (const k of ['key0', 'key1', 'key2']) if (B[k] && B.pad && !inside(B[k], B.pad)) bad.push(`${k}가 버튼 줄 밖`);
  for (const k of ['pn0', 'pn1', 'pn2', 'card', ...extra]) if (B[k] && B.arena && !inside(B[k], B.arena, 2)) bad.push(`${k}가 게임 영역 밖`);
  // The goal chip hangs from the banner's lower edge into the stage by design; it must stay clear of the HUD.
  if (B.goal && B.top && overlap(B.goal, B.top)) bad.push('goalchip↔HUD 겹침');
  // A game's main objects stay clear of the colour cards (a few px of a sticker edge is allowed).
  if (game) for (const k of extra) if (B[k] && B.panels && overlap(B[k], B.panels, 12)) bad.push(`${k}↔패널 겹침`);
  for (const k of ['key0', 'key1', 'key2']) if (B[k] && (B[k].r - B[k].l < 44 || B[k].b - B[k].t < 44)) bad.push(`${k} 터치 영역 44px 미만`);
  if (r.clipped.length) bad.push(`글자 잘림: ${r.clipped.join(', ')}`);
  check(9, bad.length === 0, `${page.size} ${where}: ${bad.join('; ')}`);
  await shot(page, where);
}
const MAIN = {
  photo: ['.stage .friends', '.stage .camera'], rope: ['.stage .climber', '.stage .minibar'], bubble: ['.stage .face'],
  rps: ['.stage .order', '.stage .ringbox'], fruit: [], clock: ['.stage .target', '.stage .watchbox'], dig: ['.stage .digger', '.stage .depth'],
};

// ═════════════════════════ Tasks ═════════════════════════
const tasks = [];
const task = (name, fn) => tasks.push({ name, fn });

// 1 · 8 · 5: each practice game from briefing through play to its result and the next briefing.
for (const [idx, G] of GAMES.entries()) {
  task(`practice-${G.id}`, async () => {
    const page = await open('iPhone 13', { query: '?debug', init: VIB });
    await page.keyboard.press('KeyA');
    await waitPhase(page, 'list', 5000);
    check(1, (await page.locator('.prow').count()) === 7 && (await page.evaluate(() => location.hash)) === '#practice', `${G.id}: 연습 목록 7줄·#practice`);
    await page.locator('.prow').nth(idx).click();
    await waitPhase(page, 'brief', 5000);
    const head = await text(page, '.briefcard .ribbon span');
    check(1, head === (G.bonus ? 'PRACTICE' : 'PRACTICE LV 1'), `${G.id}: 브리핑 머리 '${head}'`);
    check(1, (await text(page, '.briefcard .cmd')) === G.cmd, `${G.id}: 브리핑 명령 문구`);
    check(1, (await text(page, '.banner h1')) === G.name, `${G.id}: 배너 이름`);
    const k = await keys(page);
    check(1, k.every((x, i) => (G.uses.includes(i) ? !x.off && x.wait : x.off)), `${G.id}: 브리핑 중 버튼 상태(쓰는 버튼 대기, 안 쓰는 버튼 꺼짐) ${JSON.stringify(k.map((x) => [x.off, x.wait]))}`);
    check(1, (await page.evaluate(() => document.querySelector('#app').dataset.blink)) === G.id, `${G.id}: 브리핑 깜빡임`);
    // A press during briefing does nothing (no press look).
    await page.keyboard.down(['KeyA', 'KeyS', 'KeyD'][G.uses[0]]);
    check(5, !(await keys(page))[G.uses[0]].down, `${G.id}: 브리핑 중 누름에 눌림 그림이 생김`);
    await page.keyboard.up(['KeyA', 'KeyS', 'KeyD'][G.uses[0]]);
    // On GO! the buttons that go live pop; 마음 시계's stay waiting and do not (UX §3.5).
    const goPop = page.waitForFunction(() => document.querySelector('.readyword.go'), null, { timeout: 8000, polling: 'raf' })
      .then(() => page.evaluate(() => [...document.querySelectorAll('.key')].filter((k) => k.getAnimations().length).length), () => -1);
    await watchBriefing(page, G.id, `연습 ${G.id}`);
    await waitPhase(page, 'play', 5000);
    const popped = await goPop, wantPop = G.id === 'clock' ? 0 : G.uses.length;
    check(1, popped === wantPop, `${G.id}: GO! 순간 팝 애니메이션 버튼 ${popped}개 (기대 ${wantPop})`);
    const kp = await keys(page);
    check(1, kp.every((x, i) => (G.uses.includes(i) ? !x.off : x.off)), `${G.id}: 플레이 중 쓰는 버튼만 켜짐`);
    let expect = null;
    if (G.id === 'photo') {
      for (let n = 0; n < 2; n++) { await page.keyboard.press('KeyS'); await sleep(800); }
      check(1, (await page.locator('.film .frame.shot').count()) === 2, `photo: 찍은 사진 2장이 필름에`);
      expect = ['FAIL...', '다시 단계 1'];
    } else if (G.id === 'rope') {
      for (let n = 0; n < 40; n++) { await page.keyboard.press(n % 2 ? 'KeyD' : 'KeyA'); await sleep(85); }
      const g = await text(page, '.goalchip');
      check(1, /높이 (\d+)/.test(g) && +g.match(/높이 (\d+)/)[1] >= 30, `rope: 40번 번갈아 눌러 높이 30 이상(${g})`);
      const v = await vib(page);
      check(12, v.length >= 30 && v.every((ms) => ms === 20), `rope: 누름마다 진동 20ms (${v.length}번, ${[...new Set(v)]})`);
      expect = ['CLEAR!', '통과! 단계 2로'];
    } else if (G.id === 'bubble') {
      expect = ['FAIL...', '다시 단계 1'];
    } else if (G.id === 'rps') {
      // The mark shows after the 80 ms pair window and clears with the next question (0.25 s after a right one).
      const marked = page.waitForFunction(() => document.querySelector('.stage .mark.ok, .stage .mark.no'), null, { timeout: 1500, polling: 'raf' }).then(() => true, () => false);
      await page.keyboard.press('KeyS');
      check(1, await marked, 'rps: 누르면 맞음/틀림 표시');
      expect = ['FAIL...', '다시 단계 1'];
    } else if (G.id === 'fruit') {
      await page.keyboard.press('KeyA'); // no fruit near at the start: the red lane locks
      await page.waitForFunction(() => window.__keys()[0].locked, null, { timeout: 2000, polling: 'raf' }).catch(() => {});
      const kf = await keys(page);
      check(1, kf[0].locked && kf[0].cap === '잠김', `fruit: 빈 곳을 누르면 그 줄 잠김(${JSON.stringify(kf[0])})`);
      const v = await vib(page);
      check(12, JSON.stringify(v) === '[60]', `fruit: 헛손질은 누름 진동 대신 실패 진동 60ms 한 번 (${JSON.stringify(v)})`);
      expect = ['FAIL...', '다시 단계 1'];
    } else if (G.id === 'clock') {
      // Three tries: wait until the buttons go live, count the target, press.
      for (let n = 0; n < 3; n++) {
        await page.waitForFunction(() => !window.__keys()[1].wait, null, { timeout: 15000, polling: 'raf' });
        const tg = parseFloat(await text(page, '.stage .target b'));
        await sleep(tg * 1000 - 30);
        await page.keyboard.press('KeyS');
        await page.waitForFunction(() => window.__keys()[1].wait || window.__phase() !== 'play', null, { timeout: 3000, polling: 'raf' });
      }
    } else if (G.id === 'dig') {
      const seq = ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'KeyA', 'KeyS', 'KeyD'];
      for (const key of seq) { await page.keyboard.press(key); await sleep(100); }
      check(5, /DEPTH 6/.test(await text(page, '.goalchip')), `dig: A/S/D·←↓→ 여섯 번 → DEPTH 6 (${await text(page, '.goalchip')})`);
      // Auto-repeat (held key) is ignored.
      await page.evaluate(() => { for (let n = 0; n < 15; n++) dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS', key: 's', repeat: true })); });
      await sleep(100);
      check(5, /DEPTH 6/.test(await text(page, '.goalchip')), `dig: repeat 키는 무시(${await text(page, '.goalchip')})`);
      expect = ['BONUS!', '60점'];
    }
    await waitPhase(page, 'result', 40000);
    const stamp = await text(page, '.stamp strong'), line = await text(page, '.stamp p');
    log(`  ${G.id}: ${stamp} ${line}`);
    if (expect) check(1, stamp === expect[0] && line.includes(expect[1]), `${G.id}: 결과 '${stamp}' '${line}' (기대 ${expect.join(' / ')})`);
    else check(1, ['CLEAR!', 'FAIL...'].includes(stamp) && /기록 안 함/.test(line), `${G.id}: 결과 '${stamp}' '${line}'`);
    if (G.id === 'clock') check(1, (await page.locator('.stage .pn .tt').count()) === 3, 'clock: 세 시도가 모두 카드에 기록');
    const kr = await keys(page);
    check(1, kr.every((x) => x.off || x.wait), `${G.id}: 결과 중 버튼 대기`);
    await waitPhase(page, 'brief', 5000);
    const head2 = await text(page, '.briefcard .ribbon span');
    const want2 = G.bonus ? 'PRACTICE' : G.id === 'rope' ? 'PRACTICE LV 2' : G.id === 'clock' ? null : 'PRACTICE LV 1';
    if (want2) check(1, head2 === want2, `${G.id}: 다음 브리핑 '${head2}' (기대 ${want2})`);
    await quitToList(page);
    noErrors(page, 1, `연습 ${G.id}`);
  });
}

// 2: arcade to game over with no points: hearts, results, the 1.0 s lock, nothing saved, retry.
for (const size of ['iPhone 13', '320x560']) {
  task(`arcade-zero-${size}`, async () => {
    const page = await open(size);
    await page.keyboard.press('KeyS');
    await waitPhase(page, 'brief', 5000);
    check(2, (await text(page, '.briefcard .ribbon span')) === 'STAGE 1/8', 'arcade: 첫 브리핑 STAGE 1/8');
    check(2, (await page.locator('.top .hearts .heart:not(.lost)').count()) === 3, 'arcade: 하트 3개로 시작');
    await watchBriefing(page, 'photo', `아케이드 photo(${size})`);
    for (const [n, id] of [[1, 'photo'], [2, 'rope'], [3, 'bubble']]) {
      await waitPhase(page, 'play', 10000);
      if (n === 1) { await sleep(400); await layout(page, 'arcade-play', MAIN.photo, { game: true }); }
      await waitPhase(page, 'result', 30000);
      check(2, (await text(page, '.stamp strong')) === 'FAIL...' && (await page.locator('.stamp .heartlost').count()) === 1, `arcade ${id}: 안 누르면 FAIL·하트 −1`);
      check(2, (await page.locator('.top .hearts .heart.lost').count()) === n, `arcade ${id}: 깨진 하트 ${n}개`);
      if (n === 1) await layout(page, 'arcade-result');
      if (n < 3) {
        await waitPhase(page, 'brief', 5000);
        check(2, (await text(page, '.briefcard .ribbon span')) === `STAGE ${n + 1}/8`, `arcade: STAGE ${n + 1}/8 브리핑`);
        if (n === 2) await watchBriefing(page, 'bubble', `아케이드 bubble(${size})`);
      }
    }
    await waitPhase(page, 'over', 5000);
    const overAt = Date.now();
    // During the 1.0 s lock nothing starts a new run; Esc in the lock starts the lock again (UX §3.10).
    await page.keyboard.press('KeyS');
    await page.keyboard.press('Space');
    await sleep(250);
    check(2, (await phase(page)) === 'over', '게임 오버 잠금 중 S/Space로 새 판이 시작되지 않음');
    check(2, (await keys(page))[1].wait, '게임 오버 잠금 중 [다시 하기] 대기 그림');
    await sleep(Math.max(0, 600 - (Date.now() - overAt)));
    await page.keyboard.press('Escape');
    const escAt = Date.now();
    await sleep(Math.max(0, 1250 - (Date.now() - overAt)));
    const relock = (await keys(page))[1].wait;
    check(2, relock && Date.now() - escAt < 950, `잠금 중 Esc → 잠금 처음부터(1.25초 시점 대기=${relock})`);
    await page.waitForFunction(() => !window.__keys()[1].wait, null, { timeout: 3000 });
    await page.waitForFunction(() => document.querySelector('.overcard .ovscore')?.textContent === '0', null, { timeout: 4000 }).catch(() => {});
    check(2, (await text(page, '.overcard .ovscore')) === '0', `게임 오버 총점 0 (${await text(page, '.overcard .ovscore')})`);
    check(2, (await page.locator('.overcard .newrec').count()) === 0, '0점은 NEW RECORD 없음');
    check(2, (await page.evaluate(() => localStorage.getItem('party-best'))) === null, `0점은 party-best 저장 안 함`);
    check(2, /3번째 · 비눗방울 짝/.test(await text(page, '.overcard dd')), `게임 오버 도달 표시(${await text(page, '.overcard dd')})`);
    await layout(page, 'gameover');
    await page.keyboard.press('Space');
    await waitPhase(page, 'brief', 3000);
    check(2, (await text(page, '.briefcard .ribbon span')) === 'STAGE 1/8' && (await page.locator('.top .hearts .heart.lost').count()) === 0, 'Space [다시 하기] → 새 판 STAGE 1/8, 하트 3개');
    await page.keyboard.press('Escape');
    await waitPhase(page, 'pause', 2000);
    check(2, /점수 기록 안 함/.test(await text(page, '.pz .quit')), '아케이드 일시정지 [그만하기 · 점수 기록 안 함]');
    await page.locator('.pz .quit').click();
    await waitPhase(page, 'title', 2000);
    check(2, /세 버튼만으로/.test(await text(page, '.hiscore')), '기록 없을 때 타이틀에 최고 점수 없음');
    noErrors(page, 2, `아케이드 0점(${size})`);
  });
}

// 2 · 6: arcade with a broken record and sound value already stored; 100 points replace it.
task('arcade-score-broken-storage', async () => {
  const page = await open('Galaxy S9+', {
    init: () => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('party-best', 'abc'); localStorage.setItem('party-sound', '{{'); } },
  });
  check(6, /세 버튼만으로/.test(await text(page, '.hiscore')), `party-best='abc' → 기록 없음으로 표시(${await text(page, '.hiscore')})`);
  check(6, (await page.getAttribute('.snd', 'aria-pressed')) === 'true', "party-sound='{{' → 소리 켜짐");
  await page.keyboard.press('KeyS');
  await waitPhase(page, 'result', 30000); // photo, no shot
  await waitPhase(page, 'play', 10000); // rope
  for (let n = 0; n < 5; n++) { await page.keyboard.press(n % 2 ? 'ArrowRight' : 'ArrowLeft'); await sleep(120); }
  check(2, /높이 5/.test(await text(page, '.goalchip')), `rope 다섯 번 번갈아 → 높이 5 (${await text(page, '.goalchip')})`);
  await waitPhase(page, 'result', 20000);
  check(2, /\+/.test(await text(page, '.stamp p')) && (await text(page, '.stamp strong')) === 'FAIL...', 'rope 목표 미달 FAIL');
  await sleep(700);
  check(2, (await text(page, '.stamp .cu')) === '+100', `rope 점수 +100 (${await text(page, '.stamp .cu')})`);
  await waitPhase(page, 'over', 40000);
  await page.waitForFunction(() => document.querySelector('.overcard .ovscore')?.textContent === '100', null, { timeout: 4000 }).catch(() => {});
  check(2, (await text(page, '.overcard .ovscore')) === '100', `게임 오버 총점 100 (${await text(page, '.overcard .ovscore')})`);
  check(2, (await page.locator('.overcard .newrec').count()) === 1, 'NEW RECORD 표시');
  const best = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('party-best')); } catch { return 'broken'; } });
  check(2, best?.score === 100 && best.stages === 0 && /^\d{4}-\d\d-\d\d$/.test(best.at), `party-best 저장 ${JSON.stringify(best)}`);
  await layout(page, 'gameover-record');
  await page.keyboard.press('KeyA'); // 처음으로
  await waitPhase(page, 'title', 3000);
  check(2, /100/.test(await text(page, '.hiscore')), `타이틀 최고 점수 100 (${await text(page, '.hiscore')})`);
  await page.reload();
  await page.waitForFunction(() => window.__phase() === 'title');
  check(2, /100/.test(await text(page, '.hiscore')), '새로고침 뒤에도 최고 점수 100');
  noErrors(page, 6, '깨진 값 + 아케이드');
});

// 6: more broken values, and storage that throws.
task('broken-storage', async () => {
  for (const [best, snd] of [['{"score":"999"}', 'null'], ['{"score":-5}', ''], ['null', 'off '], ['[]', '1'], ['{"score":1e999}', '{"on":false}']]) {
    const page = await open('iPhone 13', { init: new Function(`localStorage.setItem('party-best', ${JSON.stringify(best)}); localStorage.setItem('party-sound', ${JSON.stringify(snd)});`) });
    check(6, /세 버튼만으로/.test(await text(page, '.hiscore')), `party-best=${best} → 기록 없음(${await text(page, '.hiscore')})`);
    check(6, (await page.getAttribute('.snd', 'aria-pressed')) === 'true', `party-sound=${JSON.stringify(snd)} → 켜짐`);
    await page.keyboard.press('KeyS');
    await waitPhase(page, 'brief', 3000);
    noErrors(page, 6, `party-best=${best}`);
    await page.context().close();
  }
  const page = await open('iPhone 13', {
    init: () => {
      const no = () => { throw new DOMException('blocked', 'SecurityError'); };
      Storage.prototype.getItem = no; Storage.prototype.setItem = no;
    },
  });
  check(6, (await page.getAttribute('.snd', 'aria-pressed')) === 'true', '저장소가 막혀도 소리 켜짐으로 시작');
  await page.click('.snd');
  check(6, (await page.getAttribute('.snd', 'aria-pressed')) === 'false', '저장소가 막혀도 소리 끄기 동작');
  await page.keyboard.press('KeyA');
  await waitPhase(page, 'list', 3000);
  await page.locator('.prow').nth(6).click();
  await waitPhase(page, 'play', 6000);
  await page.keyboard.press('KeyS');
  await waitPhase(page, 'result', 15000);
  check(6, (await text(page, '.stamp strong')) === 'BONUS!', '저장소가 막혀도 연습 끝까지');
  noErrors(page, 6, '저장소 막힘');
});

// 4: sound switch survives a reload.
task('sound', async () => {
  const page = await open('Galaxy S9+');
  check(4, (await page.getAttribute('.snd', 'aria-pressed')) === 'true' && !(await page.locator('.snd.muted').count()), '처음엔 소리 켜짐');
  await page.click('.snd');
  check(4, (await page.getAttribute('.snd', 'aria-pressed')) === 'false' && (await page.locator('.snd.muted').count()) === 1, '누르면 꺼짐 그림');
  check(4, (await page.evaluate(() => localStorage.getItem('party-sound'))) === 'off', "party-sound='off'");
  await page.reload();
  await page.waitForFunction(() => window.__phase() === 'title');
  check(4, (await page.getAttribute('.snd', 'aria-pressed')) === 'false' && (await page.locator('.snd.muted').count()) === 1, '새로고침 뒤에도 꺼짐');
  check(4, (await page.getAttribute('.snd', 'aria-label')) === '소리 켜기', '꺼짐일 때 aria-label 소리 켜기');
  await page.click('.snd');
  check(4, (await page.evaluate(() => localStorage.getItem('party-sound'))) === 'on', "다시 누르면 party-sound='on'");
  await page.reload();
  await page.waitForFunction(() => window.__phase() === 'title');
  check(4, (await page.getAttribute('.snd', 'aria-pressed')) === 'true' && !(await page.locator('.snd.muted').count()), '새로고침 뒤 켜짐');
  // Space while the sound button still has focus (after a click) must not flip it during play.
  await page.click('.snd'); await page.click('.snd');
  await page.keyboard.press('KeyA');
  await waitPhase(page, 'list', 3000);
  await page.locator('.prow').nth(6).click();
  await page.focus('.snd');
  await waitPhase(page, 'play', 6000);
  await page.keyboard.press('Space');
  check(4, (await page.getAttribute('.snd', 'aria-pressed')) === 'true', '플레이 중 Space가 포커스된 소리 버튼을 누르지 않음');
  await quitToList(page);
  noErrors(page, 4, '소리');
});

// 5: menu keys and auto-repeat on the title.
task('keyboard-menu', async () => {
  const page = await open('iPhone 13');
  await page.keyboard.press('ArrowLeft');
  await waitPhase(page, 'list', 2000);
  check(5, true, '← → 연습 목록');
  await page.keyboard.press('KeyA');
  await waitPhase(page, 'title', 2000);
  check(5, true, '목록에서 A(뒤로) → 타이틀');
  await page.keyboard.press('KeyD');
  await waitPhase(page, 'rules', 2000);
  check(5, (await page.locator('.overlay .rules').count()) === 1, 'D → 규칙');
  await page.keyboard.press('KeyS');
  await waitPhase(page, 'title', 2000);
  await page.keyboard.press('ArrowRight');
  await waitPhase(page, 'rules', 2000);
  await page.keyboard.press('ArrowDown');
  await waitPhase(page, 'title', 2000);
  check(5, true, '→ 규칙, ↓ 닫기');
  await page.evaluate(() => { for (const code of ['KeyS', 'KeyA', 'KeyD', 'ArrowDown']) dispatchEvent(new KeyboardEvent('keydown', { code, repeat: true })); });
  await page.keyboard.press('Space');
  await page.keyboard.press('Escape');
  await sleep(300);
  check(5, (await phase(page)) === 'title', `repeat 키·Space·Esc는 타이틀에서 아무 일 없음(${await phase(page)})`);
  await page.keyboard.press('ArrowDown');
  await waitPhase(page, 'brief', 2000);
  check(5, (await text(page, '.briefcard .ribbon span')) === 'STAGE 1/8', '↓ → 아케이드 시작');
  // rps uses all three: each key/arrow lights its own button during play.
  await page.keyboard.press('Escape'); await waitPhase(page, 'pause'); await page.locator('.pz .quit').click(); await waitPhase(page, 'title');
  await enterPractice(page, 3);
  await waitPhase(page, 'play', 6000);
  const seen = [];
  for (const key of ['ArrowLeft', 'ArrowDown', 'ArrowRight']) {
    await page.keyboard.down(key);
    seen.push((await keys(page)).map((k) => k.down));
    await page.keyboard.up(key);
    await sleep(700); // next question
  }
  check(5, seen.every((d, i) => d[i] && d.filter(Boolean).length === 1), `←↓→가 빨·초·파 버튼을 누름 ${JSON.stringify(seen)}`);
  await quitToList(page);
  // A focused big button presses with Enter/Space outside a run.
  await page.focus('.key.k0');
  await page.keyboard.press('Enter');
  await waitPhase(page, 'title', 2000);
  await page.focus('.key.k2');
  await page.keyboard.press('Space');
  await waitPhase(page, 'rules', 2000);
  await page.focus('.key.k1');
  await page.keyboard.press('Enter');
  await waitPhase(page, 'title', 2000);
  check(5, true, '포커스된 [뒤로]·[규칙]·[닫기]를 Enter/Space로 누름');
  // During play Space/Enter never press a focused [II] (GDD §5.3).
  await page.evaluate(() => document.activeElement?.blur());
  await enterPractice(page, 1);
  await waitPhase(page, 'play', 6000);
  await page.focus('.pause');
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await sleep(250);
  check(5, (await phase(page)) === 'play', `플레이 중 Space/Enter가 포커스된 [II]를 누르지 않음(${await phase(page)})`);
  // Waiting or off buttons show no press look, also under a held mouse button (UX §3.3).
  await quitToList(page);
  const k1 = await page.locator('.key.k1').boundingBox();
  await page.mouse.move(k1.x + k1.width / 2, k1.y + k1.height / 2);
  await page.mouse.down();
  const look = await page.evaluate(() => getComputedStyle(document.querySelector('.key.k1 .dome')).transform);
  await page.mouse.up();
  check(5, look === 'none', `꺼진 버튼을 마우스로 눌러도 눌림 그림 없음(${look})`);
  noErrors(page, 5, '키보드');
});

// 3: pause and resume in each situation (practice 밧줄 오르기; result pause; visibilitychange).
task('pause', async () => {
  const page = await open('iPhone 13');
  await enterPractice(page, 1);
  // Briefing → pause → straight back to the briefing (no 3·2·1).
  await sleep(500);
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 2000);
  const pt = await text(page, '.pausecard p');
  check(3, pt === '연습 · 단계 1 · 밧줄 오르기', `브리핑 중 일시정지 카드 '${pt}'`);
  check(3, (await keys(page))[1].label?.includes('계속') && (await keys(page))[0].off, '일시정지 중 버튼: 가운데 [계속]만');
  check(3, (await page.evaluate(() => document.querySelector('#app').dataset.blink)) === '', '브리핑 중 일시정지: 버튼 깜빡임 멈춤');
  await layout(page, 'pause-brief');
  await sleep(2600); // longer than the briefing: it must not run on while paused
  check(3, (await phase(page)) === 'pause', '일시정지 중 브리핑이 넘어가지 않음');
  await page.keyboard.press('Space');
  await waitPhase(page, 'brief', 1000);
  check(3, (await page.evaluate(() => document.querySelector('#app').dataset.blink)) === 'rope', '브리핑 중 멈춤 → [계속] → 3·2·1 없이 브리핑부터(깜빡임 다시)');
  // READY → pause → back to the briefing.
  await waitPhase(page, 'ready', 5000);
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 2000);
  await page.keyboard.press('Enter');
  await waitPhase(page, ['brief', 'count'], 1000);
  check(3, (await phase(page)) === 'brief', 'READY 중 멈춤 → Enter → 브리핑부터');
  // Play → pause: the clock stops; 3·2·1; Esc during 3·2·1 → pause card, 3·2·1 from the start.
  await waitPhase(page, 'play', 6000);
  for (let n = 0; n < 6; n++) { await page.keyboard.press(n % 2 ? 'KeyD' : 'KeyA'); await sleep(90); }
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 1000);
  const p1 = await text(page, '.pausecard p');
  const left1 = parseFloat(p1.match(/남은 ([\d.]+)초/)?.[1]);
  check(3, Number.isFinite(left1) && left1 < 10, `플레이 중 일시정지 카드에 남은 시간 '${p1}'`);
  const goal1 = await text(page, '.goalchip');
  await page.keyboard.press('KeyA'); // pad off while paused
  await sleep(1500);
  check(3, (await text(page, '.goalchip')) === goal1 && (await phase(page)) === 'pause', '일시정지 중 시간·점수 그대로, A 무시');
  await page.keyboard.press('Space');
  await waitPhase(page, 'count', 1000);
  const c1 = await text(page, '.pz .readyword');
  await page.waitForFunction(() => document.querySelector('.pz .readyword')?.textContent === '2', null, { timeout: 1500, polling: 'raf' });
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 1000);
  check(3, c1 === '3', '3·2·1은 3부터');
  check(3, true, '3·2·1 중 Esc → 일시정지 카드');
  await sleep(1200);
  check(3, (await phase(page)) === 'pause', '3·2·1 중 멈춘 뒤 저절로 이어지지 않음');
  await page.keyboard.press('Space');
  await waitPhase(page, 'count', 1000);
  check(3, (await text(page, '.pz .readyword')) === '3', '다시 [계속] → 3·2·1 처음부터');
  check(3, (await keys(page)).every((k) => k.off), '3·2·1 중 버튼 대기/꺼짐');
  await waitPhase(page, 'play', 3000);
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 1000);
  const left2 = parseFloat((await text(page, '.pausecard p')).match(/남은 ([\d.]+)초/)?.[1]);
  check(3, left2 <= left1 && left1 - left2 < 0.5, `멈춘 자리에서 이어짐(남은 ${left1} → ${left2})`);
  await page.keyboard.press('Space');
  await waitPhase(page, 'play', 3000);
  // visibilitychange (app hidden) → pause.
  await hide(page, true);
  await waitPhase(page, 'pause', 1000);
  check(3, true, '앱 가림(visibilitychange) → 일시정지');
  await hide(page, false);
  await sleep(300);
  check(3, (await phase(page)) === 'pause', '다시 보여도 저절로 이어지지 않음');
  await page.keyboard.press('Space');
  await waitPhase(page, 'play', 3000);
  // Result → pause: the result clock stops; [계속] runs out its time left with no 3·2·1, then the next briefing.
  await waitPhase(page, 'result', 15000);
  const stamp = await text(page, '.stamp strong');
  await sleep(300);
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 1000);
  await layout(page, 'pause-result');
  await sleep(2000);
  check(3, (await phase(page)) === 'pause' && (await page.locator('.arena > .overlay.result').count()) === 1, '결과 중 일시정지: 결과가 넘어가지 않음');
  // Timed in the page from the Space keydown to the briefing's frame (prev: the frame before it, see untilBrief).
  // Installed and running before the key is sent (an unawaited evaluate can reach the page after the key).
  await page.evaluate(() => { window.__watch = new Promise((done) => {
    let t0 = null, last = null, stamp = null;
    const seen = new Set();
    addEventListener('keydown', (e) => { if (e.code === 'Space') t0 ??= performance.now(); }, { capture: true });
    const loop = () => {
      const now = performance.now(), ph = window.__phase();
      if (t0 != null) {
        seen.add(ph);
        if (ph === 'result') stamp ??= document.querySelector('.stamp strong')?.textContent;
        if (ph === 'brief' || now - t0 > 4000) return done({ ms: Math.round(now - t0), prev: Math.round((last ?? now) - t0), seen: [...seen], stamp });
        last = now;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }); });
  await page.keyboard.press('Space');
  const w = await page.evaluate(() => window.__watch);
  check(3, !w.seen.includes('count') && w.seen.includes('result') && w.stamp === stamp, `결과 중 [계속] → 3·2·1 없이 같은 결과 도장(${w.seen})`);
  check(3, w.ms > 800 && w.prev < 1700, `결과 남은 시간 ${w.ms}ms(직전 프레임 ${w.prev}ms) (멈춘 0.3초 뒤 남은 약 1.2초)`);
  // Back (hashchange) during play → pause and the hash stays #play.
  await waitPhase(page, 'play', 6000);
  await page.goBack();
  await waitPhase(page, 'pause', 2000);
  await page.waitForFunction(() => location.hash === '#play', null, { timeout: 2000 }).catch(() => {});
  check(3, (await hash(page)) === '#play', '뒤로 가기 → 일시정지, 주소 #play 유지');
  await page.locator('.pz .quit').click();
  await waitPhase(page, 'list', 2000);
  check(3, true, '연습 [그만하기] → 연습 목록');
  noErrors(page, 3, '일시정지');
});

// 3 · 7: 마음 시계 — no looping animation while the digits hide; a pause while hidden restarts the try.
task('clock-hidden', async () => {
  const page = await open('iPhone 13');
  await enterPractice(page, 5);
  await watchBriefing(page, 'clock', '마음 시계(가림 검사)');
  await waitPhase(page, 'play', 5000);
  const target1 = await text(page, '.stage .target b');
  await page.waitForFunction(() => document.querySelector('.watchbox')?.classList.contains('hidden'), null, { timeout: 8000, polling: 'raf' });
  const loops = new Set();
  for (let n = 0; n < 4; n++) { for (const l of await page.evaluate(() => window.__loops())) loops.add(l); await sleep(150); }
  check(7, loops.size === 0, `가림 중 반복 애니메이션 ${loops.size}개: ${[...loops].slice(0, 8).join(', ')}`);
  check(7, (await page.evaluate(() => document.querySelector('.top .lcd').classList.contains('hot'))) === false, '가림 중 LCD 경고 깜빡임 없음');
  await shot(page, 'clock-hidden');
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 1000);
  check(3, /시도 1\/3/.test(await text(page, '.pausecard p')), `마음 시계 일시정지 카드 '${await text(page, '.pausecard p')}'`);
  await page.keyboard.press('Space');
  await waitPhase(page, 'play', 3000);
  const st = await page.evaluate(() => ({ idle: document.querySelector('.watchbox').classList.contains('idle'), hidden: document.querySelector('.watchbox').classList.contains('hidden'), tt: document.querySelectorAll('.stage .pn .tt').length }));
  check(3, st.idle && !st.hidden && st.tt === 0, `가림 중 멈춤 → [계속] 뒤 그 시도를 새로(목표 표시부터) ${JSON.stringify(st)} 목표 ${target1} → ${await text(page, '.stage .target b')}`);
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 1000);
  check(3, /시도 1\/3/.test(await text(page, '.pausecard p')), '새로 시작한 시도도 1/3');
  await page.locator('.pz .quit').click();
  await waitPhase(page, 'list', 2000);
  noErrors(page, 7, '마음 시계 가림');
});

// 3: hidden during a result: only the result clock stops, no pause card; back → it runs out its time left (UX §3.10).
task('result-hidden', async () => {
  const page = await open('iPhone 13');
  await enterPractice(page, 6);
  await waitPhase(page, 'result', 20000);
  await sleep(300);
  await hide(page, true);
  await sleep(2000);
  check(3, (await phase(page)) === 'result', `결과 중 앱 가림: 일시정지 카드 없이 결과에 머묾(${await phase(page)})`);
  await hide(page, false);
  const r0 = Date.now();
  const seen = new Set();
  while (Date.now() - r0 < 3000) {
    const ph = await phase(page);
    seen.add(ph);
    if (ph === 'brief') break;
    await sleep(40);
  }
  const rest = Date.now() - r0;
  check(3, !seen.has('pause') && !seen.has('count') && seen.has('brief') && rest > 800 && rest < 1700, `다시 보이면 남은 시간만큼 뒤 브리핑(${rest}ms, ${[...seen]})`);
  await quitToList(page);
  noErrors(page, 3, '결과 중 가림');
});

// 10: menus by touch taps (phones: no click follows a tap on the pad); a finger down before the pad changed never presses.
task('touch-menu', async () => {
  const page = await open('Galaxy S9+', { init: VIB });
  await page.tap('.key.k2');
  await waitPhase(page, 'rules', 2000);
  check(10, true, '탭 [규칙] → 규칙');
  await page.tap('.key.k1');
  await waitPhase(page, 'title', 2000);
  check(10, true, '탭 [닫기] → 타이틀');
  await page.tap('.key.k0');
  await waitPhase(page, 'list', 2000);
  await page.tap('.key.k0');
  await waitPhase(page, 'title', 2000);
  check(10, true, '탭 [연습] → 목록, 탭 [뒤로] → 타이틀');
  await page.tap('.key.k0');
  await waitPhase(page, 'list', 2000);
  await page.locator('.prow').nth(1).tap();
  await waitPhase(page, 'brief', 3000);
  await page.tap('.pause');
  await waitPhase(page, 'pause', 2000);
  await page.tap('.key.k1');
  await waitPhase(page, 'brief', 2000);
  check(10, true, '탭 [II] → 일시정지, 탭 [계속] → 브리핑부터');
  await waitPhase(page, 'play', 6000);
  for (let n = 0; n < 6; n++) { await page.tap(n % 2 ? '.key.k2' : '.key.k0'); await sleep(100); }
  check(10, /높이 6/.test(await text(page, '.goalchip')), `플레이 중 탭 여섯 번 → 높이 6 (${await text(page, '.goalchip')})`);
  const v = await vib(page);
  check(12, v.length === 6 && v.every((ms) => ms === 20), `탭마다 진동 20ms ${JSON.stringify(v)}`);
  // A finger already down when the pause card appears does not press [계속] when it lifts (GDD §3.6, §5.7).
  const release = await touchHold(page, '.key.k1');
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 2000);
  await release();
  await sleep(250);
  check(10, (await phase(page)) === 'pause', `일시정지 전부터 누르던 손가락을 떼도 [계속]이 눌리지 않음(${await phase(page)})`);
  await page.tap('.key.k1');
  await waitPhase(page, 'count', 1000);
  check(10, true, '새로 탭한 [계속] → 3·2·1');
  await waitPhase(page, 'play', 3000);
  await page.tap('.pause');
  await waitPhase(page, 'pause', 2000);
  await page.tap('.pz .quit');
  await waitPhase(page, 'list', 2000);
  check(10, true, '탭 [그만하기] → 연습 목록');
  noErrors(page, 10, '터치 메뉴');
});

// 10 · 12: arcade to game over by touch: the heart's 60 ms vibration, the lock, a finger held over the unlock, [다시 하기].
task('touch-gameover', async () => {
  const page = await open('Galaxy S9+', { init: VIB });
  await page.tap('.key.k1');
  await waitPhase(page, 'brief', 3000);
  check(10, (await text(page, '.briefcard .ribbon span')) === 'STAGE 1/8', '탭 [START] → STAGE 1/8');
  await waitPhase(page, 'result', 30000);
  // The heart breaks 0.35 s into the result (result clock): wait for it or for the result to end, whichever is first
  // (a fixed wait missed it once when a busy machine stalled frames).
  await page.waitForFunction(() => window.__vib.includes(60) || window.__phase() !== 'result', null, { timeout: 5000, polling: 'raf' }).catch(() => {});
  check(12, (await vib(page)).includes(60), `하트 −1 진동 60ms ${JSON.stringify(await vib(page))}`);
  await waitPhase(page, 'over', 90000);
  await sleep(300);
  const release = await touchHold(page, '.key.k1'); // down during the 1.0 s lock
  await page.waitForFunction(() => !window.__keys()[1].wait, null, { timeout: 3000 });
  await release();
  await sleep(250);
  check(10, (await phase(page)) === 'over', `잠금 중 누른 손가락을 풀린 뒤 떼도 [다시 하기]가 눌리지 않음(${await phase(page)})`);
  await page.tap('.key.k1');
  await waitPhase(page, 'brief', 3000);
  check(10, (await text(page, '.briefcard .ribbon span')) === 'STAGE 1/8', '탭 [다시 하기] → 새 판');
  check(11, (await hash(page)) === '#play', '[다시 하기]는 같은 #play 기록에 머묾');
  await page.tap('.pause');
  await waitPhase(page, 'pause', 2000);
  await page.tap('.pz .quit');
  await waitPhase(page, 'title', 2000);
  check(11, !page.url().includes('#'), `[그만하기] 뒤 주소 끝에 # 없음(${page.url()})`);
  await page.goBack();
  check(11, page.url() === 'about:blank', `타이틀에서 뒤로 → 허브(앞 페이지) (${page.url()})`);
  noErrors(page, 10, '터치 게임 오버');
});

// 11: the back button's path (UX §3.13): title → hub, rules and list → title, during a run → pause.
task('back', async () => {
  // Rules → [닫기] → back: the hub, not the title again.
  let page = await open('Galaxy S9+');
  await page.tap('.key.k2');
  await waitPhase(page, 'rules', 2000);
  check(11, (await hash(page)) === '#rules', '규칙 주소 #rules');
  await page.tap('.key.k1');
  await waitPhase(page, 'title', 2000);
  check(11, !page.url().includes('#'), `[닫기] 뒤 주소 끝에 # 없음(${page.url()})`);
  await page.goBack();
  check(11, page.url() === 'about:blank', `규칙 → [닫기] → 뒤로 → 허브 (${page.url()})`);
  await page.context().close();
  // Practice → [II] → [그만하기] → back → title → back → hub.
  page = await open('Galaxy S9+');
  await page.tap('.key.k0');
  await waitPhase(page, 'list', 2000);
  await page.locator('.prow').nth(1).tap();
  await waitPhase(page, 'brief', 3000);
  check(11, (await hash(page)) === '#play', '판 주소 #play');
  await page.tap('.pause');
  await waitPhase(page, 'pause', 2000);
  await page.tap('.pz .quit');
  await waitPhase(page, 'list', 2000);
  check(11, (await hash(page)) === '#practice', '[그만하기] → 연습 목록 #practice');
  await page.goBack();
  await waitPhase(page, 'title', 2000);
  check(11, !page.url().includes('#'), `목록에서 뒤로 → 타이틀, 주소 끝에 # 없음(${page.url()})`);
  await page.goBack();
  check(11, page.url() === 'about:blank', `그 다음 뒤로 → 허브 (${page.url()})`);
  await page.context().close();
  // Back on rules → title; forward → rules again. Arcade: back → pause (twice: nothing more), [그만하기] → title.
  page = await open('iPhone 13');
  await page.keyboard.press('KeyD');
  await waitPhase(page, 'rules', 2000);
  await page.goBack();
  await waitPhase(page, 'title', 2000);
  check(11, !page.url().includes('#'), `규칙에서 뒤로 → 타이틀(${page.url()})`);
  await page.goForward();
  await waitPhase(page, 'rules', 2000);
  check(11, true, '앞으로 → 규칙');
  await page.keyboard.press('KeyS');
  await waitPhase(page, 'title', 2000);
  await page.keyboard.press('KeyS');
  await waitPhase(page, 'brief', 3000);
  for (const n of [1, 2]) {
    await page.goBack();
    await waitPhase(page, 'pause', 2000);
    await page.waitForFunction(() => location.hash === '#play', null, { timeout: 2000 }).catch(() => {});
    check(11, (await hash(page)) === '#play', `판 중 뒤로 ${n}번 → 일시정지, #play 유지`);
  }
  await page.locator('.pz .quit').click();
  await waitPhase(page, 'title', 2000);
  check(11, !page.url().includes('#'), `아케이드 [그만하기] → 타이틀, 주소 끝에 # 없음(${page.url()})`);
  await page.goBack();
  check(11, page.url() === 'about:blank', `그 다음 뒤로 → 허브 (${page.url()})`);
  await page.context().close();
  // A link or reload with a hash starts at the title, without the hash.
  page = await open('Galaxy S9+', { query: '#practice' });
  check(11, (await phase(page)) === 'title' && !page.url().includes('#'), `#practice로 열면 타이틀, 해시 없음(${page.url()})`);
  noErrors(page, 11, '뒤로 가기');
});

// 9: every screen at three sizes; console errors; overlaps and boxes off screen.
for (const size of Object.keys(SIZES)) {
  task(`layout-${size}`, async () => {
    const page = await open(size);
    await layout(page, 'title', ['.stage .hiscore', '.stage .crew']);
    await page.keyboard.press('KeyD');
    await waitPhase(page, 'rules');
    await layout(page, 'rules', ['.overlay .rules']);
    await page.keyboard.press('KeyS');
    await waitPhase(page, 'title');
    await page.keyboard.press('KeyA');
    await waitPhase(page, 'list');
    await layout(page, 'list', ['.plist']);
    const lastRow = await page.evaluate(() => {
      const l = document.querySelector('.plist'), rows = [...l.querySelectorAll('.prow')];
      const lb = l.getBoundingClientRect();
      return { fits: rows.every((r) => r.getBoundingClientRect().bottom <= lb.bottom + 1), scroll: l.scrollHeight > l.clientHeight };
    });
    check(9, lastRow.fits || lastRow.scroll, `${size} 연습 목록: 줄이 잘리는데 스크롤도 안 됨`);
    for (const [idx, G] of GAMES.entries()) {
      await page.locator('.prow').nth(idx).click();
      await waitPhase(page, 'brief', 5000);
      await sleep(250);
      await layout(page, `${G.id}-brief`, ['.briefcard']);
      await waitPhase(page, 'play', 5000);
      await sleep(300);
      await layout(page, `${G.id}-play`, MAIN[G.id], { game: true });
      await page.keyboard.press('Escape');
      await waitPhase(page, 'pause', 2000);
      await layout(page, `${G.id}-pause`);
      if (G.id === 'dig') {
        await page.keyboard.press('Space');
        await waitPhase(page, 'play', 3000);
        await waitPhase(page, 'result', 15000);
        await sleep(400);
        await layout(page, 'dig-result');
        await page.keyboard.press('Escape');
        await waitPhase(page, 'pause', 2000);
      }
      await page.locator('.pz .quit').click();
      await waitPhase(page, 'list', 2000);
    }
    noErrors(page, 9, `${size} 전체 화면`);
  });
}

// ── 보강 (13–17) ──
const PORTRAIT = SIZES['iPhone 13'].viewport;
const LANDSCAPE = { width: PORTRAIT.height, height: PORTRAIT.width };
// Practice 땅파기 (index 6): its result comes 10 s after play starts, no input needed.
async function toResult(page, idx = 6) {
  await enterPractice(page, idx);
  await waitPhase(page, 'play', 6000);
  await waitPhase(page, 'result', 20000);
}
// Time until the next briefing, timed in the page from when it is visible and upright (so a slow resize or a
// busy test machine does not count), with the phases seen on the way (a 3·2·1 or a pause card shows up there).
// prev is the last frame before the briefing: the app can only move on in a frame, so a frame stalled by a busy
// machine (seen: 1.4 s) overshoots ms but not prev; "not too long" is checked on prev, "not too short" on ms.
const untilBrief = (page, max = 4000) => page.evaluate((max) => new Promise((done) => {
  const seen = new Set(), start = performance.now(), turned = matchMedia('(orientation: landscape) and (pointer: coarse)');
  let from = null, last = start;
  const loop = () => {
    const ph = window.__phase(), now = performance.now();
    seen.add(ph);
    if (from == null && !document.hidden && !turned.matches) from = now;
    if (ph === 'brief' || now - start > max) return done({ ms: Math.round(now - (from ?? start)), prev: Math.round(last - (from ?? start)), seen: [...seen] });
    last = now;
    requestAnimationFrame(loop);
  };
  // Only in frames: media query changes (the app's own turn event) are reported in a frame before its callbacks.
  requestAnimationFrame(loop);
}), max);
const pzShown = (page) => page.evaluate(() => document.querySelector('.pz').classList.contains('show'));
// Screen and address agree: title ↔ no hash, list ↔ #practice, rules ↔ #rules, a run ↔ #play.
async function hashAgrees(page) {
  const [ph, h] = [await phase(page), await hash(page)];
  const want = { title: '', list: '#practice', rules: '#rules' }[ph] ?? '#play';
  return { ok: h === want && page.url().startsWith(URL0), ph, h };
}

// 15: two fingers on two menu buttons; slide off A onto B; pointercancel; a stale press on a mouse.
async function touches(page) {
  const cdp = await page.context().newCDPSession(page);
  const at = async (sel) => { const b = await page.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  return { cdp, at, send };
}
// 13: a result turned to landscape stops with no card and runs out its time left once upright again.
task('result-rotate', async () => {
  const page = await open('iPhone 13');
  check(13, await page.evaluate(() => matchMedia('(pointer: coarse)').matches), 'iPhone 13 에뮬레이션: pointer coarse');
  await toResult(page);
  await sleep(300);
  await page.setViewportSize(LANDSCAPE);
  await page.waitForFunction(() => matchMedia('(orientation: landscape)').matches, null, { timeout: 2000 });
  await sleep(2000);
  check(13, (await phase(page)) === 'result' && !(await pzShown(page)), `결과 중 가로 → 카드 없이 결과에 멈춤(${await phase(page)}, pz ${await pzShown(page)})`);
  await shot(page, 'result-landscape');
  await page.setViewportSize(PORTRAIT);
  const r = await untilBrief(page);
  check(13, r.seen.includes('result') && !r.seen.includes('count') && !r.seen.includes('pause'), `세로로 돌아오면 결과가 이어짐(${r.seen})`);
  check(13, r.ms > 800 && r.prev < 1700, `세로 뒤 결과 남은 시간 ${r.ms}ms(직전 프레임 ${r.prev}ms) (약 1.2초)`);
  // Turned, then Esc in landscape: the pause card; upright again: still paused; [계속] → time left, no 3·2·1.
  await waitPhase(page, 'result', 20000);
  await sleep(300);
  await page.setViewportSize(LANDSCAPE);
  await sleep(300);
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 1000);
  check(13, true, '결과 가로 멈춤 중 Esc → 일시정지 카드');
  await page.setViewportSize(PORTRAIT);
  await sleep(1800);
  check(13, (await phase(page)) === 'pause', `Esc 뒤 세로로 돌아와도 카드 유지(${await phase(page)})`);
  await page.keyboard.press('Space');
  const r2 = await untilBrief(page);
  check(13, !r2.seen.includes('count') && r2.ms > 800 && r2.prev < 1700, `[계속] → 결과 남은 시간 ${r2.ms}ms(직전 프레임 ${r2.prev}ms) (${r2.seen})`);
  // Rotation during play → pause card; upright → card stays.
  await waitPhase(page, 'play', 6000);
  await page.setViewportSize(LANDSCAPE);
  await waitPhase(page, 'pause', 1000);
  await page.setViewportSize(PORTRAIT);
  await sleep(500);
  check(13, (await phase(page)) === 'pause', '플레이 중 가로 → 일시정지, 세로로 와도 카드 유지');
  await page.locator('.pz .quit').click();
  await waitPhase(page, 'list', 2000);
  noErrors(page, 13, '결과 중 회전');
});

// After a failed check left a pause card (or a held result) up: upright, visible, [계속], so the next case can run.
async function unstick(page) {
  await page.setViewportSize(PORTRAIT);
  await hide(page, false);
  await sleep(100);
  if ((await phase(page)) === 'pause') { await page.keyboard.press('Space'); await sleep(100); }
  if ((await phase(page)) === 'result') await waitPhase(page, 'brief', 5000);
}
// 13: a hidden result (no card) and Esc, [II], back, rotation in every order.
task('result-hidden-combos', async () => {
  const page = await open('iPhone 13');
  await toResult(page);
  await sleep(200);
  // hidden → Esc (while hidden) → visible: the card stays; [계속] → time left.
  await hide(page, true);
  await sleep(200);
  check(13, (await phase(page)) === 'result' && !(await pzShown(page)), '결과 중 가림 → 카드 없이 멈춤');
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 1000);
  await hide(page, false);
  await sleep(1800);
  check(13, (await phase(page)) === 'pause', `가림 중 Esc → 보여도 카드 유지(${await phase(page)})`);
  await page.keyboard.press('Enter');
  let r = await untilBrief(page);
  check(13, !r.seen.includes('count') && r.ms > 900 && r.prev < 1800, `가림+Esc 뒤 [계속] → 결과 남은 시간 ${r.ms}ms(직전 프레임 ${r.prev}ms) (${r.seen})`);
  // hidden → landscape → visible (still landscape): held; upright: runs out.
  await unstick(page);
  await waitPhase(page, 'result', 20000);
  await sleep(200);
  await hide(page, true);
  await page.setViewportSize(LANDSCAPE);
  await sleep(200);
  await hide(page, false);
  await sleep(1800);
  check(13, (await phase(page)) === 'result' && !(await pzShown(page)), `가림→가로→보임: 아직 가로라 카드 없이 멈춤(${await phase(page)})`);
  await page.setViewportSize(PORTRAIT);
  r = await untilBrief(page);
  check(13, r.seen.includes('result') && r.ms > 900 && r.prev < 1800, `세로로 오면 결과 남은 시간 ${r.ms}ms(직전 프레임 ${r.prev}ms) (${r.seen})`);
  // landscape → hidden → upright while hidden → visible: runs out only once visible.
  await unstick(page);
  await waitPhase(page, 'result', 20000);
  await sleep(200);
  await page.setViewportSize(LANDSCAPE);
  await sleep(100);
  await hide(page, true);
  await page.setViewportSize(PORTRAIT);
  await sleep(1800);
  check(13, (await phase(page)) === 'result', `가로→가림→(가린 채) 세로: 아직 멈춤(${await phase(page)})`);
  await hide(page, false);
  r = await untilBrief(page);
  check(13, r.seen.includes('result') && r.ms > 900 && r.prev < 1800, `보이면 결과 남은 시간 ${r.ms}ms(직전 프레임 ${r.prev}ms) (${r.seen})`);
  // hidden → [II] tap → visible → still the card; then back (hashchange) on the card → card, #play.
  await unstick(page);
  await waitPhase(page, 'result', 20000);
  await sleep(200);
  await hide(page, true);
  await page.locator('.pause').click();
  await waitPhase(page, 'pause', 1000);
  await hide(page, false);
  await sleep(300);
  await page.goBack();
  await page.waitForFunction(() => location.hash === '#play', null, { timeout: 2000 }).catch(() => {});
  await sleep(300);
  check(13, (await phase(page)) === 'pause' && (await hash(page)) === '#play', `가림+[II]+뒤로 → 카드, #play (${await phase(page)} ${await hash(page)})`);
  await page.keyboard.press('Space');
  r = await untilBrief(page);
  check(13, !r.seen.includes('count') && r.ms > 900 && r.prev < 1800, `[계속] → 결과 남은 시간 ${r.ms}ms(직전 프레임 ${r.prev}ms) (${r.seen})`);
  // Esc during a held result twice: one card; Space once → result, not a 3·2·1.
  await unstick(page);
  await waitPhase(page, 'result', 20000);
  await sleep(200);
  await hide(page, true);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await hide(page, false);
  await sleep(200);
  check(13, (await phase(page)) === 'pause' && (await page.locator('.pz .pausecard').count()) === 1, '가림 중 Esc 두 번 → 카드 하나');
  if ((await phase(page)) !== 'pause') { await page.keyboard.press('Escape'); await waitPhase(page, 'pause', 2000); }
  await page.locator('.pz .quit').click();
  await waitPhase(page, 'list', 2000);
  noErrors(page, 13, '결과 중 가림 조합');
});

// 14: back on the game over screen → title; then forward and back again stay sane.
task('over-back', async () => {
  const page = await open('Galaxy S9+');
  await page.keyboard.press('KeyS');
  await waitPhase(page, 'over', 120000);
  await sleep(1200);
  await page.goBack();
  await waitPhase(page, 'title', 2000);
  check(14, !page.url().includes('#') && page.url().startsWith(URL0), `게임 오버에서 뒤로 → 타이틀, # 없음(${page.url()})`);
  check(14, (await keys(page))[1].label?.includes('START'), '타이틀 버튼으로 바뀜');
  // Forward onto the ended run's entry steps back off it: still the title, no hash, and one back leaves the app.
  await page.goForward();
  await sleep(400);
  const ag = await hashAgrees(page);
  check(14, ag.ph === 'title' && ag.ok, `그 뒤 앞으로 → 끝난 판 기록에서 물러나 타이틀, # 없음(${ag.ph} ${ag.h})`);
  await page.goBack();
  check(14, page.url() === 'about:blank', `다음 뒤로 → 허브(${page.url()})`);
  noErrors(page, 14, '게임 오버 뒤로');
});

// 16: [처음으로] pressed twice quickly on game over leaves the title, not the app.
task('over-double-home', async () => {
  const page = await open('Galaxy S9+');
  await page.keyboard.press('KeyS');
  await waitPhase(page, 'over', 120000);
  await sleep(1300);
  // Two keydowns in the same task: the second reaches the game over pad again (still showing) before the title.
  await page.evaluate(() => { for (let n = 0; n < 2; n++) dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', bubbles: true })); }).catch(() => {});
  await sleep(800);
  const inApp = page.url().startsWith(URL0);
  check(16, inApp && (await phase(page)) === 'title' && !page.url().includes('#'), `게임 오버 [처음으로] 두 번(같은 순간) → 타이틀에 머묾(${page.url()})`);
  if (!inApp) { await page.goto(URL0); await page.waitForFunction(() => window.__phase() === 'title'); }
  // Two fingers: [처음으로] and [다시 하기] lifted together after the lock: one action only.
  await page.keyboard.press('KeyS');
  await waitPhase(page, 'over', 120000);
  await sleep(1300);
  const T = await touches(page);
  const k0 = await T.at('.key.k0'), k1 = await T.at('.key.k1');
  await T.send('touchStart', [{ ...k0, id: 1 }]);
  await T.send('touchStart', [{ ...k0, id: 1 }, { ...k1, id: 2 }]);
  await T.send('touchEnd', []);
  await sleep(800);
  const ph2 = page.url().startsWith(URL0) ? await phase(page) : page.url();
  const ag2 = page.url().startsWith(URL0) ? await hashAgrees(page) : { ok: false, h: '' };
  check(16, (ph2 === 'title' || ph2 === 'brief') && ag2.ok, `게임 오버 두 손가락([처음으로]+[다시 하기]) 동시에 떼기 → 한쪽만, 화면 '${ph2}'·주소 '${ag2.h}' 일치`);
  await T.cdp.detach();
  noErrors(page, 16, '[처음으로] 연타');
});

// 14: list → back → title; reload with a hash → title, no '#'.
task('list-back-reload', async () => {
  let page = await open('iPhone 13');
  await page.keyboard.press('KeyA');
  await waitPhase(page, 'list', 2000);
  await page.goBack();
  await waitPhase(page, 'title', 2000);
  check(14, !page.url().includes('#'), `연습 목록에서 브라우저 뒤로 → 타이틀, # 없음(${page.url()})`);
  await page.keyboard.press('KeyA');
  await waitPhase(page, 'list', 2000);
  await page.keyboard.press('KeyA'); // [뒤로]
  await waitPhase(page, 'title', 2000);
  check(14, !page.url().includes('#'), `목록 [뒤로] → 타이틀(${page.url()})`);
  // Reload during a run (#play), on the list (#practice), on the rules (#rules).
  for (const [key, want, h] of [['KeyS', 'brief', '#play'], ['KeyA', 'list', '#practice'], ['KeyD', 'rules', '#rules']]) {
    await page.keyboard.press(key);
    await waitPhase(page, want, 3000);
    check(14, (await hash(page)) === h, `${want} 주소 ${h}`);
    await page.reload();
    await page.waitForURL(URL0, { timeout: 5000 }).catch(() => {});
    await page.waitForFunction(() => window.__phase() === 'title', null, { timeout: 5000 });
    check(14, !page.url().includes('#') && page.url() === URL0, `${h}에서 새로고침 → 타이틀, 주소 끝 # 없음(${page.url()})`);
    check(14, (await keys(page))[1].label?.includes('START'), `${h} 새로고침 뒤 타이틀 버튼`);
  }
  noErrors(page, 14, '목록 뒤로·새로고침');
  await page.context().close();
  // After a reload on #practice, one back leaves the app (no dead step on a second copy of the title).
  page = await open('iPhone 13');
  await page.keyboard.press('KeyA');
  await waitPhase(page, 'list', 2000);
  await page.reload();
  await page.waitForURL(URL0, { timeout: 5000 }).catch(() => {});
  await page.waitForFunction(() => window.__phase() === 'title', null, { timeout: 5000 });
  await page.goBack();
  await sleep(500);
  check(14, page.url() === 'about:blank', `#practice 새로고침 뒤 뒤로 한 번 → 허브(${page.url()})`);
});

task('multitouch', async () => {
  const page = await open('Galaxy S9+');
  const T = await touches(page);
  const k0 = await T.at('.key.k0'), k1 = await T.at('.key.k1'), k2 = await T.at('.key.k2');
  // Two fingers: 연습 then 규칙 down. CDP touchEnd lists the points that lift. Lift 연습 first (30 ms / next event)
  // → the practice list only (규칙 is off there by the time its finger lifts).
  const backToTitle = async () => {
    for (let n = 0; n < 4 && page.url().startsWith(URL0) && (await phase(page)) !== 'title'; n++) { await page.goBack(); await sleep(300); }
    if (!page.url().startsWith(URL0)) { await page.goto(URL0); }
    await waitPhase(page, 'title', 5000);
  };
  for (const gap of [30, 0]) {
    await T.send('touchStart', [{ ...k0, id: 1 }]);
    await T.send('touchStart', [{ ...k0, id: 1 }, { ...k2, id: 2 }]);
    await T.send('touchEnd', [{ ...k0, id: 1 }]);
    if (gap) await sleep(gap);
    await T.send('touchEnd', []);
    await sleep(500);
    const ag = await hashAgrees(page);
    check(15, ag.ph === 'list' && ag.ok, `두 손가락(연습·규칙) 연습 먼저 ${gap}ms 뒤 규칙 떼기 → 연습 목록 하나만(${ag.ph} ${ag.h})`);
    await backToTitle();
  }
  // Both fingers lift in the same event (two pointerups before any hashchange): one action only, so one back
  // returns to the title.
  {
    await T.send('touchStart', [{ ...k0, id: 1 }]);
    await T.send('touchStart', [{ ...k0, id: 1 }, { ...k2, id: 2 }]);
    await T.send('touchEnd', []);
    await sleep(500);
    const ag = await hashAgrees(page);
    await page.goBack();
    await sleep(400);
    const after = page.url().startsWith(URL0) ? await phase(page) : page.url();
    check(15, ['list', 'rules'].includes(ag.ph) && after === 'title', `두 손가락 동시에 떼기 → 메뉴 하나만 눌림(뒤로 한 번에 타이틀): 뗀 뒤 '${ag.ph}' ${ag.h}, 뒤로 뒤 '${after}'`);
    await backToTitle();
  }
  // Slide: down on 연습, move onto 규칙, lift there → nothing.
  await T.send('touchStart', [{ ...k0, id: 1 }]);
  await T.send('touchMove', [{ x: (k0.x + k2.x) / 2, y: k0.y, id: 1 }]);
  await T.send('touchMove', [{ ...k2, id: 1 }]);
  await T.send('touchEnd', []);
  await sleep(500);
  check(15, (await phase(page)) === 'title', `연습을 누르고 규칙 위로 밀어 떼기 → 아무것도 안 눌림(${await phase(page)})`);
  await backToTitle();
  // pointercancel (touchCancel) on START → no run.
  await T.send('touchStart', [{ ...k1, id: 1 }]);
  await T.send('touchCancel', []);
  await sleep(500);
  check(15, (await phase(page)) === 'title', `START 누르다 취소(touchcancel) → 시작 안 함(${await phase(page)})`);
  // A pointerup on 규칙 from a press on 연습 must not leave 연습 armed: a later release on 연습 that began elsewhere does nothing.
  await page.mouse.move(k0.x, k0.y);
  await page.mouse.down();
  await page.mouse.move(k2.x, k2.y, { steps: 3 });
  await page.mouse.up();
  await sleep(300);
  check(15, (await phase(page)) === 'title', `마우스: 연습 눌러 규칙에서 떼기 → 아무것도(${await phase(page)})`);
  const st = await page.locator('.stage').boundingBox();
  await page.mouse.move(st.x + 20, st.y + 20);
  await page.mouse.down();
  await page.mouse.move(k0.x, k0.y, { steps: 3 });
  await page.mouse.up();
  await sleep(400);
  check(15, (await phase(page)) === 'title', `마우스: 화면에서 눌러 연습 위에서 떼기 → 아무것도(남은 눌림 없음)(${await phase(page)})`);
  await backToTitle();
  await T.cdp.detach();
  noErrors(page, 15, '멀티 터치');
});

// 16: quick presses right after each screen change: no exceptions, screen and address agree, never leaves the app.
task('rapid-switch', async () => {
  const page = await open('iPhone 13');
  const home = async () => {
    if (!page.url().startsWith(URL0)) { await page.goto(URL0); await page.waitForFunction(() => window.__phase() === 'title'); return; }
    for (let n = 0; n < 5 && (await phase(page)) !== 'title'; n++) {
      const ph = await phase(page);
      if (['brief', 'ready', 'play', 'result', 'over', 'count'].includes(ph)) await page.keyboard.press('Escape');
      if ((await phase(page)) === 'pause') await page.locator('.pz .quit').click();
      else if (ph === 'rules') await page.keyboard.press('KeyS');
      else if (ph === 'list') await page.keyboard.press('KeyA');
      await sleep(400);
    }
  };
  // Rules [닫기] twice, list [뒤로] twice: by key presses a few ms apart (the second may land on the new title, which
  // is fine), and as two keydowns in the same task (both before the hashchange): never leaves the app, and the screen
  // matches the address.
  for (const [open1, want, close, label] of [['KeyD', 'rules', 'KeyS', '규칙 [닫기]'], ['KeyA', 'list', 'KeyA', '목록 [뒤로]']]) {
    for (const how of ['20ms', '같은 순간']) {
      await page.keyboard.press(open1);
      await waitPhase(page, want, 2000);
      if (how === '20ms') { await page.keyboard.press(close); await sleep(20); await page.keyboard.press(close); }
      else await page.evaluate((c) => { for (let n = 0; n < 2; n++) dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true })); }, close).catch(() => {});
      await sleep(700);
      const inApp = page.url().startsWith(URL0);
      const ag = inApp ? await hashAgrees(page) : { ok: false, ph: '-', h: page.url() };
      check(16, inApp && ag.ok, `${label} 두 번(${how}) → 앱 안, 화면 '${ag.ph}'·주소 '${ag.h}' 일치`);
      await home();
    }
  }
  // Open and close in a row with no wait: A (list), A (back), D (rules), S (close) …
  const seqs = [['KeyA', 'KeyD'], ['KeyD', 'KeyA'], ['KeyA', 'KeyA', 'KeyD', 'KeyS'], ['KeyD', 'KeyS', 'KeyA', 'KeyA'], ['KeyD', 'KeyS', 'KeyD', 'KeyS', 'KeyA']];
  for (const sq of seqs) {
    for (const k of sq) { await page.keyboard.press(k); await sleep(5); }
    await sleep(600);
    const ag = await hashAgrees(page);
    check(16, ag.ok, `연타 ${sq.map((k) => k.slice(3)).join('')}: 화면 '${ag.ph}'과 주소 '${ag.h}' 일치, 앱 안(${page.url()})`);
    await home();
  }
  // Random mashing over the title, list, rules and back buttons for a while (no arcade: S only on the rules).
  let seed = 7;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  const trace = [];
  for (let n = 0; n < 60; n++) {
    const ph = await phase(page);
    const k = ph === 'rules' ? (rnd() < 0.6 ? 'KeyS' : 'Escape') : ph === 'list' ? (rnd() < 0.7 ? 'KeyA' : 'KeyD') : rnd() < 0.5 ? 'KeyA' : 'KeyD';
    const gap = Math.round(rnd() * 40);
    trace.push(`${ph}:${k.replace('Key', '')}+${gap}`);
    await page.keyboard.press(k);
    await sleep(gap);
    if (!page.url().startsWith(URL0)) break;
  }
  await sleep(600);
  // Timing-dependent, so only noted here (the cases above pin the same flaw down deterministically).
  if (!page.url().startsWith(URL0)) log(`  [16] 참고: 무작위 연타 중 앱을 벗어남, 마지막 누름 ${trace.slice(-6).join(' ')}`);
  else if (!(await hashAgrees(page)).ok) log(`  [16] 참고: 무작위 연타 뒤 화면·주소 불일치 ${JSON.stringify(await hashAgrees(page))}`);
  check(16, page.errors.length === 0, `무작위 연타 60번: 페이지 오류 ${page.errors.length}개`);
  // Two menu presses in a row on the title before the first hashchange (연습, then 규칙): one screen, one entry.
  await home();
  await Promise.all([page.keyboard.press('KeyA'), page.keyboard.press('KeyD')]);
  await sleep(500);
  const agAD = await hashAgrees(page);
  await page.goBack();
  await sleep(400);
  const afterAD = page.url().startsWith(URL0) ? await hashAgrees(page) : { ph: page.url(), h: '' };
  check(16, agAD.ok && afterAD.ph === 'title', `타이틀에서 A·D 연달아 → 화면 하나만 열리고 뒤로 한 번에 타이틀(연 뒤 '${agAD.ph}' ${agAD.h}, 뒤로 뒤 '${afterAD.ph}' ${afterAD.h})`);
  // Touch taps right after changes: tap 연습, tap a row at once, back to the list, [그만하기].
  await home();
  await page.tap('.key.k0');
  await page.locator('.prow').nth(0).tap({ timeout: 2000 }).catch(() => {});
  await waitPhase(page, ['brief', 'list'], 2000);
  await page.tap('.pause').catch(() => {});
  await page.locator('.pz .quit').tap({ timeout: 2000 }).catch(() => {});
  await sleep(600);
  const ag = await hashAgrees(page);
  check(16, ag.ok, `탭 연타(연습→첫 줄→II→그만하기): 화면 '${ag.ph}'·주소 '${ag.h}' 일치`);
  noErrors(page, 16, '화면 전환 연타');
});

// 17: one practice game at 4× CPU slowdown: no errors, it reaches its result and the next briefing; long tasks noted.
task('cpu-throttle', async () => {
  const page = await open('Galaxy S9+', { init: () => {
    window.__lt = [];
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch {}
  } });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  for (const [idx, id, keysSeq] of [[4, 'fruit', ['KeyA', 'KeyS', 'KeyD']], [2, 'bubble', null]]) {
    await enterPractice(page, idx);
    await waitPhase(page, 'play', 8000);
    const playAt = await page.evaluate(() => performance.now());
    const pressAt = [];
    const tEnd = Date.now() + 25000;
    while ((await phase(page)) === 'play' && Date.now() < tEnd) {
      pressAt.push(await page.evaluate(() => performance.now()));
      if (keysSeq) await page.keyboard.press(keysSeq[pressAt.length % 3]);
      else { await page.keyboard.down('KeyA'); await page.keyboard.down('KeyD'); await page.keyboard.up('KeyA'); await page.keyboard.up('KeyD'); }
      await sleep(350);
    }
    await waitPhase(page, 'result', 30000);
    const resAt = await page.evaluate(() => performance.now());
    await waitPhase(page, 'brief', 8000);
    const lt = await page.evaluate(() => window.__lt);
    const inPlay = lt.filter(([s]) => s >= playAt && s < resAt);
    const nearPress = inPlay.filter(([s, d]) => pressAt.some((p) => s <= p + 100 && s + d >= p - 50));
    const nearRes = lt.filter(([s, d]) => s <= resAt + 50 && s + d >= resAt - 300);
    log(`  [17] ${id} 4× 감속: 플레이 중 long task ${inPlay.length}개(최장 ${Math.round(Math.max(0, ...inPlay.map((x) => x[1])))}ms), 누름 ±100ms 안 ${nearPress.length}개/누름 ${pressAt.length}번, 결과 전환 ${nearRes.length}개(최장 ${Math.round(Math.max(0, ...nearRes.map((x) => x[1])))}ms)`);
    check(17, true, `${id} 4× 감속 → 결과 → 다음 브리핑`);
    await page.keyboard.press('Escape');
    await waitPhase(page, 'pause', 3000);
    await page.locator('.pz .quit').click();
    await waitPhase(page, 'list', 3000);
    await page.keyboard.press('KeyA');
    await waitPhase(page, 'title', 3000);
  }
  await shot(page, 'cpu-throttle');
  noErrors(page, 17, 'CPU 4배 감속');
});

// 14: after a run ends, its #play entry is no way back into a run: forward steps off it, and [그만하기] still
// goes where the mode says (UX §3.7 Z3: arcade → title, practice → list).
task('run-forward', async () => {
  const page = await open('Galaxy S9+');
  await enterPractice(page, 1);
  await quitToList(page);
  await page.goForward();
  await sleep(400);
  let ag = await hashAgrees(page);
  check(14, ag.ph === 'list' && ag.ok, `연습 [그만하기] 뒤 앞으로 → 목록에 머묾(${ag.ph} ${ag.h})`);
  await page.keyboard.press('KeyA');
  await waitPhase(page, 'title', 2000);
  await page.keyboard.press('KeyS');
  await waitPhase(page, 'brief', 2000);
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 2000);
  await page.locator('.pz .quit').click();
  await waitPhase(page, ['title', 'list'], 2000);
  await sleep(300);
  ag = await hashAgrees(page);
  check(14, ag.ph === 'title' && ag.ok, `그 뒤 아케이드 [그만하기] → 타이틀(${ag.ph} ${ag.h})`);
  await page.goForward();
  await sleep(400);
  ag = await hashAgrees(page);
  check(14, ag.ph === 'title' && ag.ok, `아케이드 [그만하기] 뒤 앞으로 → 타이틀에 머묾(${ag.ph} ${ag.h})`);
  await page.keyboard.press('KeyS');
  await waitPhase(page, 'brief', 2000);
  check(14, (await hash(page)) === '#play', '다시 START → #play');
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 2000);
  await page.locator('.pz .quit').click();
  await waitPhase(page, 'title', 2000);
  await sleep(300);
  check(14, (await hashAgrees(page)).ok, '[그만하기] → 타이틀, 주소 일치');
  await page.goBack();
  check(14, page.url() === 'about:blank', `그 다음 뒤로 → 허브(${page.url()})`);
  noErrors(page, 14, '끝난 판 앞으로');
});

// 15: two fingers lifted together on the title's [START] and [연습]: one action, and the address agrees.
task('title-two-fingers', async () => {
  const page = await open('Galaxy S9+');
  const T = await touches(page);
  const k0 = await T.at('.key.k0'), k1 = await T.at('.key.k1');
  for (const [first, second, want] of [[k0, k1, 'list'], [k1, k0, 'brief']]) {
    await T.send('touchStart', [{ ...first, id: 1 }]);
    await T.send('touchStart', [{ ...first, id: 1 }, { ...second, id: 2 }]);
    await T.send('touchEnd', []);
    await sleep(500);
    const ag = await hashAgrees(page);
    check(15, ag.ph === want && ag.ok, `타이틀 두 손가락 동시에 떼기 → 먼저 뗀 쪽 하나만('${ag.ph}' ${ag.h}, 기대 ${want})`);
    if (ag.ph === 'list') await page.keyboard.press('KeyA');
    else { await page.keyboard.press('Escape'); await waitPhase(page, 'pause', 2000); await page.locator('.pz .quit').click(); }
    await waitPhase(page, 'title', 2000);
    await sleep(300);
  }
  await page.goBack();
  check(15, page.url() === 'about:blank', `그 뒤 타이틀에서 뒤로 한 번 → 허브(${page.url()})`);
  await T.cdp.detach();
  noErrors(page, 15, '타이틀 두 손가락');
});

// 18: the press look lasts from down to up (GDD §5.1), never on a waiting button; Enter on a focused [그만하기]
// is that button; the heart's sound and vibration run on the result clock; flash() restarts only its own animations.
task('press-look', async () => {
  const page = await open('Galaxy S9+', { init: VIB });
  await enterPractice(page, 1); // 밧줄 오르기: 빨·파
  await waitPhase(page, 'play', 6000);
  const release = await touchHold(page, '.key.k0');
  await sleep(250);
  check(18, (await keys(page))[0].down, '손가락을 누르고 있는 동안 눌림 그림 유지(0.25초)');
  await release();
  check(18, !(await keys(page))[0].down, '떼면 눌림 그림이 풀림');
  await page.keyboard.down('KeyD');
  await sleep(250);
  check(18, (await keys(page))[2].down, '키를 누르고 있는 동안 눌림 그림 유지');
  await page.keyboard.up('KeyD');
  check(18, !(await keys(page))[2].down, '키를 떼면 풀림');
  const hold = await touchHold(page, '.key.k2');
  await waitPhase(page, 'result', 15000);
  check(18, !(await keys(page))[2].down && (await keys(page))[2].wait, '누른 채 결과(대기)가 되면 눌림 그림 없음');
  await hold();
  // Enter on a focused [그만하기]: that button (practice → list), not [계속].
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 2000);
  await page.focus('.pz .quit');
  await page.keyboard.press('Enter');
  await waitPhase(page, ['list', 'count', 'brief'], 2000);
  check(18, (await phase(page)) === 'list', `포커스된 [그만하기]에서 Enter → 연습 목록(${await phase(page)})`);
  // flash(): a child's own animation that starts meanwhile is not restarted by a repeat; the class's own is.
  const r = await page.evaluate(async () => {
    const { flash } = await import('./src/views/fx.js');
    const raf = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    const box = document.createElement('div'), play = document.createElement('div');
    box.className = 'stage'; play.className = 'play';
    box.append(play); document.body.append(box);
    flash(box, 'shake', 240);
    await raf();
    const child = document.createElement('div');
    child.className = 'sfx'; child.textContent = 'X';
    const started = new Promise((ok) => child.addEventListener('animationstart', ok, { once: true }));
    box.append(child);
    await started;
    await new Promise((ok) => setTimeout(ok, 80));
    const a = child.getAnimations()[0], before = a.currentTime;
    flash(box, 'shake', 240);
    const out = { before, after: a.currentTime, own: play.getAnimations()[0]?.currentTime ?? null };
    box.remove();
    return out;
  });
  check(18, r.after >= r.before && r.before > 0, `flash 반복이 자식의 다른 애니메이션을 처음으로 돌리지 않음(${Math.round(r.before)} → ${Math.round(r.after)}ms)`);
  check(18, r.own === 0, `flash 반복은 그 클래스의 애니메이션을 처음부터(${r.own})`);
  // The heart breaks 0.35 s into a failed arcade result: paused or quit before that, it never sounds.
  await page.keyboard.press('KeyA');
  await waitPhase(page, 'title', 2000);
  await page.keyboard.press('KeyS');
  await waitPhase(page, 'result', 30000);
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 1000);
  const v0 = (await vib(page)).length;
  await sleep(600);
  check(18, (await vib(page)).length === v0, `결과 0.35초 전에 멈추면 하트 진동 없음 ${JSON.stringify(await vib(page))}`);
  await page.locator('.pz .quit').click();
  await waitPhase(page, 'title', 2000);
  await sleep(600);
  check(18, (await vib(page)).length === v0, `그만두면 타이틀에서 하트 진동 없음 ${JSON.stringify(await vib(page))}`);
  noErrors(page, 18, '눌림 그림·효과·하트');
});

// ── 보강 (19–23) ──
// The menu still answers: the screen drawn changes on a key press and comes back (an input left locked fails here).
async function alive(page, area, where) {
  if (!page.url().startsWith(URL0)) return check(area, false, `${where}: 앱 밖(${page.url()})`);
  const ph = await phase(page);
  log(`  [${area}] ${where}: '${ph}' ${await hash(page)} · 기록 ${await page.evaluate(() => history.length)}개`);
  const go = { title: ['KeyD', 'rules', 'KeyS', 'title'], rules: ['KeyS', 'title', 'KeyD', 'rules'], list: ['KeyA', 'title', 'KeyA', 'list'] }[ph];
  if (!go) return check(area, false, `${where}: 메뉴 화면이 아님(${ph})`);
  let ok = true;
  for (let n = 0; n < 4 && ok; n += 2) {
    await page.keyboard.press(go[n]);
    try { await waitPhase(page, go[n + 1], 2000); } catch { ok = false; }
  }
  const ag = await hashAgrees(page);
  return check(area, ok && ag.ok, `${where}: 메뉴가 이어서 동작(시작 '${ph}', 지금 '${ag.ph}' ${ag.h})`);
}
// Wait until our own history steps have landed (the address agrees with the screen and stops changing).
async function settle(page, ms = 400) {
  let last = null;
  for (let n = 0; n < 20; n++) {
    await sleep(ms / 4);
    let now;
    try { now = page.url().startsWith(URL0) ? `${await phase(page)}${await hash(page)}` : page.url(); } catch { now = null; } // mid-navigation
    if (now && now === last) return;
    last = now;
  }
}

// 19: [닫기]/[뒤로]/[그만하기] in the app and the browser's back right after it, and [닫기] pressed many times.
task('lock-close-back', async () => {
  const page = await open('iPhone 13');
  // Rules: [닫기] three times in the same moment → the title, which still answers.
  await page.keyboard.press('KeyD');
  await waitPhase(page, 'rules', 2000);
  await page.evaluate(() => { for (let n = 0; n < 3; n++) { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS', bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyS', bubbles: true })); } });
  await settle(page);
  check(19, (await phase(page)) === 'title', `규칙 [닫기] 세 번(같은 순간) → 타이틀(${await phase(page)})`);
  await alive(page, 19, '규칙 [닫기] 세 번 뒤');
  // Rules: [닫기] tapped three times by touch, 40 ms apart.
  await page.keyboard.press('KeyD');
  await waitPhase(page, 'rules', 2000);
  {
    const T = await touches(page);
    const k1 = await T.at('.key.k1');
    for (let n = 0; n < 3; n++) { await T.send('touchStart', [{ ...k1, id: n + 1 }]); await T.send('touchEnd', []); await sleep(40); }
    await T.cdp.detach();
  }
  await settle(page);
  const ph3 = await phase(page);
  // A later tap lands on the title's START (the screen changed under it): a run, which we leave again.
  const inRun = ['brief', 'ready', 'play'].includes(ph3);
  check(19, (ph3 === 'title' || inRun) && (await hashAgrees(page)).ok, `규칙 [닫기] 터치 세 번(40ms) → 타이틀 또는 새 판, 주소 일치(${ph3} ${await hash(page)})`);
  if (inRun) { await page.keyboard.press('Escape'); await waitPhase(page, 'pause', 2000); await page.locator('.pz .quit').click(); await waitPhase(page, 'title', 2000); await settle(page); }
  await alive(page, 19, '규칙 [닫기] 터치 세 번 뒤');
  // Practice: [그만하기] and the browser's back right after (no wait) → list or title, which still answers.
  await enterPractice(page, 1);
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 2000);
  await page.locator('.pz .quit').click({ noWaitAfter: true });
  await page.goBack().catch(() => {});
  await settle(page);
  if (page.url().startsWith(URL0)) {
    const ph = await phase(page);
    check(19, ['list', 'title'].includes(ph) && (await hashAgrees(page)).ok, `연습 [그만하기] 직후 브라우저 뒤로 → 목록/타이틀, 주소 일치(${ph} ${await hash(page)})`);
    await alive(page, 19, '연습 [그만하기]+뒤로 뒤');
  } else check(19, false, `연습 [그만하기] 직후 뒤로 한 번에 앱 밖으로 감(${page.url()})`);
  // List: [뒤로] and history.back() in the same moment → at most out of the app; never stuck in it.
  if ((await phase(page)) !== 'list') { await page.keyboard.press('KeyA'); await waitPhase(page, 'list', 2000); }
  await enterPractice(page, 2);
  await quitToList(page);
  await settle(page);
  await page.evaluate(() => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', bubbles: true })); history.back(); }).catch(() => {});
  await settle(page);
  if (page.url().startsWith(URL0)) await alive(page, 19, '목록 [뒤로]+history.back() 같은 순간 뒤');
  else {
    check(19, page.url() === 'about:blank', `목록 [뒤로]+뒤로 → 허브(${page.url()})`);
    await page.goForward().catch(() => {});
    await page.waitForFunction(() => window.__phase?.() && window.__phase() !== 'loading', null, { timeout: 5000 }).catch(() => {});
    await settle(page);
    await alive(page, 19, '목록 [뒤로]+뒤로로 나갔다가 앞으로 돌아온 뒤');
  }
  noErrors(page, 19, '뒤로·닫기 연타');
});

// 19: [뒤로] on the list or [닫기] on the rules, then the browser's back twice in a row (open() starts on
// about:blank, the hub here): the hub, and forward brings back an app that answers. Then from a practice run.
for (const [name, key, want, closeKey] of [['list', 'KeyA', 'list', 'KeyA'], ['rules', 'KeyD', 'rules', 'KeyS']]) {
  task(`lock-${name}-backback`, async () => {
    const page = await open('Galaxy S9+');
    await page.keyboard.press(key);
    await waitPhase(page, want, 2000);
    await page.keyboard.press(closeKey);
    await page.goBack().catch(() => {});
    await page.goBack().catch(() => {});
    await settle(page);
    check(19, page.url() === 'about:blank', `${want} 앱 [닫기/뒤로] 직후 브라우저 뒤로 두 번 → 허브(${page.url()})`);
    await page.goForward().catch(() => {});
    await page.waitForFunction(() => window.__phase?.() && window.__phase() !== 'loading', null, { timeout: 5000 }).catch(() => {});
    await settle(page);
    await alive(page, 19, `${want} [닫기/뒤로]+뒤로 두 번 뒤 앞으로`);
    // Now in the app: the in-app close and ONE browser back at once, from a screen two steps deep (list → run).
    await page.keyboard.press('KeyA');
    await waitPhase(page, ['list', 'title'], 2000);
    if ((await phase(page)) !== 'list') { await page.keyboard.press('KeyA'); await waitPhase(page, 'list', 2000); }
    await page.locator('.prow').nth(0).click();
    await waitPhase(page, 'brief', 3000);
    await page.keyboard.press('Escape');
    await waitPhase(page, 'pause', 2000);
    await page.locator('.pz .quit').click({ noWaitAfter: true });
    await page.goBack().catch(() => {});
    await page.goBack().catch(() => {});
    await settle(page);
    if (page.url().startsWith(URL0)) await alive(page, 19, `${want}: 연습 [그만하기]+뒤로 두 번 뒤`);
    else {
      await page.goForward().catch(() => {});
      await page.waitForFunction(() => window.__phase?.() && window.__phase() !== 'loading', null, { timeout: 5000 }).catch(() => {});
      await settle(page);
      await alive(page, 19, `${want}: 연습 [그만하기]+뒤로 두 번으로 나갔다가 앞으로`);
    }
    noErrors(page, 19, `${want} 뒤로 두 번`);
  });
}

// 19: random quick mixes of menu keys, Esc, [그만하기], the browser's back and forward with 0–60 ms between them;
// after each mix settles the app is either left (forward brings it back) or answers its menu. Fixed seeds.
task('lock-fuzz', async () => {
  const page = await open('iPhone 13');
  const N = +(process.env.PARTY_FUZZ ?? 20);
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
  const ACTS = ['KeyA', 'KeyS', 'KeyD', 'Escape', 'quit', 'back', 'back', 'back', 'forward'];
  for (let n = 0; n < N; n++) {
    // Start two entries deep or more: a practice run (briefing or paused), the list, the rules or an arcade run.
    const start = ['practice', 'paused', 'list', 'rules', 'arcade'][n % 5];
    if (start === 'practice' || start === 'paused') { await enterPractice(page, n % 6); if (start === 'paused') { await page.keyboard.press('Escape'); await waitPhase(page, 'pause', 2000); } }
    else await page.keyboard.press({ list: 'KeyA', rules: 'KeyD', arcade: 'KeyS' }[start]);
    await sleep(150);
    const done = [start];
    for (let m = 0; m < 4; m++) {
      const a = ACTS[Math.floor(rnd() * ACTS.length)], gap = [0, 0, 10, 30, 60][Math.floor(rnd() * 5)];
      done.push(`${a}+${gap}`);
      try {
        if (!page.url().startsWith(URL0)) break;
        if (a === 'back') page.goBack({ timeout: 3000 }).catch(() => {});
        else if (a === 'forward') page.goForward({ timeout: 3000 }).catch(() => {});
        else if (a === 'quit') await page.evaluate(() => document.querySelector('.pz .quit')?.click()).catch(() => {});
        else await page.evaluate((c) => { dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code: c, bubbles: true })); }, a).catch(() => {});
      } catch {}
      if (gap) await sleep(gap);
    }
    await sleep(300);
    await settle(page);
    if (!page.url().startsWith(URL0)) {
      await page.goForward().catch(() => {});
      await page.waitForFunction(() => window.__phase?.() && window.__phase() !== 'loading', null, { timeout: 5000 }).catch(() => {});
      await settle(page);
    }
    if (!page.url().startsWith(URL0)) { check(19, false, `섞기 ${n}: 앞으로 가도 앱으로 못 돌아옴(${page.url()}) ${done.join(' ')}`); await page.goto(URL0); await settle(page); continue; }
    // Out of a run (pause card, or a run going): leave it with [그만하기] first.
    let ph = await phase(page);
    if (!['title', 'list', 'rules'].includes(ph)) {
      if (ph !== 'pause') { await page.keyboard.press('Escape'); await sleep(100); }
      await page.locator('.pz .quit').click({ timeout: 2000 }).catch(() => {});
      await settle(page);
      ph = await phase(page);
    }
    const ok = await alive(page, 19, `섞기 ${n} [${done.join(' ')}]`);
    if (!ok) { await page.goto(URL0); await settle(page); }
  }
  noErrors(page, 19, '섞기');
});

// 20: reload on #play and #rules (and a paused #play, and a practice #play two deep), then one back → the hub
// (about:blank, the entry before the app), not past it.
for (const [name, steps, want] of [
  ['play', ['KeyS'], 'brief'], ['rules', ['KeyD'], 'rules'], ['practice-play', ['KeyA', 'prow'], 'brief'], ['paused', ['KeyS', 'Escape'], 'pause'],
]) {
  task(`reload-${name}`, async () => {
    const page = await open('iPhone 13');
    const len0 = await page.evaluate(() => history.length);
    for (const s of steps) {
      if (s === 'prow') { await waitPhase(page, 'list', 2000); await page.locator('.prow').nth(1).click(); }
      else await page.keyboard.press(s);
    }
    await waitPhase(page, want, 3000);
    const h = await hash(page);
    await page.reload();
    await page.waitForFunction(() => window.__phase?.() === 'title', null, { timeout: 5000 });
    await settle(page);
    check(20, (await hashAgrees(page)).ok && (await phase(page)) === 'title', `${h}(${name}) 새로고침 → 타이틀, 주소 일치(${await phase(page)} ${await hash(page)})`);
    await alive(page, 20, `${name} 새로고침 뒤`);
    await page.goBack();
    await settle(page);
    check(20, page.url() === 'about:blank', `${name} 새로고침 뒤 뒤로 한 번 → 허브(앱 밖), 지나치지 않음(${page.url()})`);
    if (page.url() === 'about:blank') {
      // Not past it: the blank page is the first entry and the app is still forward of it.
      await page.goForward();
      await page.waitForFunction(() => window.__phase?.() && window.__phase() !== 'loading', null, { timeout: 5000 }).catch(() => {});
      await settle(page);
      check(20, page.url().startsWith(URL0), `허브에서 앞으로 → 다시 앱(${page.url()})`);
      const len1 = await page.evaluate(() => history.length).catch(() => -1);
      check(20, len1 <= len0 + steps.length + 1, `기록 수 ${len0} → ${len1}`);
    }
    noErrors(page, 20, `${name} 새로고침`);
  });
}

// 21: a finger whose touch is cancelled (no pointerup), and a finger held while the window loses focus.
task('finger-cancel-blur', async () => {
  const page = await open('Galaxy S9+');
  const T = await touches(page);
  // Menu: cancel on 연습 → no look left, no press; then a normal tap works.
  const k0 = await T.at('.key.k0');
  await T.send('touchStart', [{ ...k0, id: 1 }]);
  check(21, (await keys(page))[0].down, '타이틀 [연습] 누르는 중 눌림 그림');
  await T.send('touchCancel', []);
  await sleep(100);
  check(21, !(await keys(page))[0].down && (await phase(page)) === 'title', `touchcancel → 눌림 그림 없음, 아무것도 안 눌림(${JSON.stringify((await keys(page)).map((k) => k.down))} ${await phase(page)})`);
  await T.send('touchStart', [{ ...k0, id: 2 }]);
  await T.send('touchEnd', []);
  await waitPhase(page, 'list', 2000).catch(() => {});
  check(21, (await phase(page)) === 'list', `취소 뒤 [연습] 탭 → 연습 목록(${await phase(page)})`);
  // Play: two fingers, one cancelled → its button up, the other stays down until it lifts.
  await page.locator('.prow').nth(1).click(); // 밧줄: 빨·파
  await waitPhase(page, 'play', 6000);
  const a = await T.at('.key.k0'), b = await T.at('.key.k2');
  await T.send('touchStart', [{ ...a, id: 3 }]);
  await T.send('touchStart', [{ ...a, id: 3 }, { ...b, id: 4 }]);
  await T.send('touchCancel', []);
  await sleep(100);
  let k = await keys(page);
  check(21, !k[0].down && !k[2].down, `플레이 중 두 손가락 touchcancel → 둘 다 눌림 그림 없음(${k.map((x) => x.down)})`);
  // Held finger, then the window loses focus (blur) → the look does not stay.
  await T.send('touchStart', [{ ...a, id: 5 }]);
  await sleep(50);
  check(21, (await keys(page))[0].down, '플레이 중 누르는 동안 눌림 그림');
  await page.evaluate(() => dispatchEvent(new Event('blur')));
  await sleep(100);
  k = await keys(page);
  check(21, !k[0].down, `누른 채 창 blur → 눌림 그림이 남지 않음(${k.map((x) => x.down)})`);
  await T.send('touchEnd', []);
  await sleep(100);
  check(21, !(await keys(page))[0].down, 'blur 뒤 손가락을 떼면 눌림 그림 없음');
  // Key held, blur, and the keyup never comes (lost to the other window): the look goes, and a new press works.
  await page.keyboard.down('KeyD');
  await page.evaluate(() => dispatchEvent(new Event('blur')));
  await sleep(50);
  check(21, !(await keys(page))[2].down, '키 누른 채 blur → 눌림 그림 없음');
  await page.keyboard.up('KeyD');
  await T.cdp.detach();
  await page.keyboard.press('Escape');
  await waitPhase(page, 'pause', 2000);
  await page.locator('.pz .quit').click();
  await waitPhase(page, 'list', 2000);
  noErrors(page, 21, '손가락 취소·blur');
});

// 22: a result hidden and shown again four times: it runs 1.5 s of visible time in all, no card, no 3·2·1.
task('result-hide-repeat', async () => {
  const page = await open('iPhone 13');
  for (const [label, plan] of [['짧게 4번', [200, 400, 100, 400, 100, 400, 100, 400]], ['아주 짧게 8번', [100, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50]]]) {
    await enterPractice(page, 6);
    await waitPhase(page, 'play', 6000);
    // In the page: from the first frame of the result, toggle hidden on the plan (visible, hidden, visible, …),
    // and add up the visible time until the briefing's frame (vis) and until the frame before it (prev).
    const r = await page.evaluate((plan) => new Promise((done) => {
      const set = (h) => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
        document.dispatchEvent(new Event('visibilitychange'));
      };
      const seen = new Set(), ev = [];
      let vis = 0, prev = 0, last = 0, start = 0, i = 0, hidden = false, next = 0, gap = 0;
      const loop = () => {
        const now = performance.now(), ph = window.__phase();
        if (!start) {
          if (ph !== 'result') return requestAnimationFrame(loop);
          start = last = now; next = now + plan[0];
        }
        prev = vis;
        if (!hidden) vis += now - last;
        gap = Math.max(gap, now - last);
        last = now;
        seen.add(ph + (document.querySelector('.pz').classList.contains('show') ? '+card' : ''));
        if (ph === 'brief') return done({ vis: Math.round(vis), prev: Math.round(prev), seen: [...seen], gap: Math.round(gap), ev: ev.join(' ') + ` B${Math.round(now - start)}` });
        if (i < plan.length && now >= next) { hidden = !hidden; set(hidden); i++; next = now + (plan[i] ?? 0); ev.push(`${hidden ? 'H' : 'V'}${Math.round(now - start)}`); }
        if (now - start > 15000) return done({ vis: Math.round(vis), prev: Math.round(prev), seen: [...seen], timeout: true, gap: Math.round(gap), ev: ev.join(' ') });
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }), plan);
    check(22, !r.timeout && r.seen.every((s) => s === 'result' || s === 'brief'), `결과 중 가림 반복(${label}): 결과만 보이다 다음 브리핑, 카드·3·2·1 없음(${r.seen})`);
    // The result ends in the first frame after 1.5 s of visible time: not before (vis), not a frame later (prev).
    check(22, r.vis >= 1450 && r.prev <= 1530, `결과 중 가림 반복(${label}): 보인 시간 ${r.prev}–${r.vis}ms에 끝남(기대 1500ms; 최장 프레임 간격 ${r.gap}ms; ${r.ev})`);
    await hide(page, false);
    await page.keyboard.press('Escape');
    await waitPhase(page, 'pause', 2000);
    await page.locator('.pz .quit').click();
    await waitPhase(page, 'list', 2000);
    await page.keyboard.press('KeyA');
    await waitPhase(page, 'title', 2000);
  }
  noErrors(page, 22, '결과 가림 반복');
});

// 23: game over → [다시 하기] three times (game clock sped up in the page: performance.now × __warp), then back →
// title and back again → hub; the history does not grow.
const WARP = () => {
  const now = performance.now.bind(performance);
  let base = now(), at = base, w = 1;
  performance.now = () => at + (now() - base) * w;
  window.__setWarp = (x) => { at = performance.now(); base = now(); w = x; };
};
task('retry-repeat-back', async () => {
  const page = await open('Galaxy S9+', { init: WARP });
  const len0 = await page.evaluate(() => history.length);
  await page.evaluate(() => { window.__setWarp(8); });
  await page.keyboard.press('KeyS');
  for (let n = 0; n < 3; n++) {
    await waitPhase(page, 'over', 90000);
    await page.evaluate(() => { window.__setWarp(1); });
    await page.waitForFunction(() => !document.querySelector('.key.k1').classList.contains('wait'), null, { timeout: 3000 });
    if (n < 2) {
      await page.keyboard.press(n === 0 ? 'Space' : 'KeyS'); // Space and the button itself
      await waitPhase(page, 'brief', 2000);
      check(23, (await hash(page)) === '#play', `[다시 하기] ${n + 1}번째 → 새 판 #play`);
      await page.evaluate(() => { window.__setWarp(8); });
    }
  }
  const len1 = await page.evaluate(() => history.length);
  check(23, len1 === len0 + 1, `[다시 하기] 두 번 뒤 기록 수 ${len0} → ${len1} (판 기록 하나만)`);
  await page.goBack();
  await waitPhase(page, 'title', 2000).catch(() => {});
  await settle(page);
  const ag = page.url().startsWith(URL0) ? await hashAgrees(page) : { ok: false, ph: page.url(), h: '' };
  check(23, ag.ph === 'title' && ag.ok, `게임 오버에서 뒤로 → 타이틀(${ag.ph} ${ag.h})`);
  if (ag.ph === 'title') await alive(page, 23, '[다시 하기] 반복 뒤 타이틀');
  await page.goBack();
  await settle(page);
  check(23, page.url() === 'about:blank', `한 번 더 뒤로 → 허브(${page.url()})`);
  noErrors(page, 23, '[다시 하기] 반복');
});

// ── Run ──
const todo = tasks.filter((t) => !ONLY || ONLY.test(t.name));
log(`${todo.length} tasks, ${CONCURRENCY} at a time · ${URL0} · shots → ${SHOTS}`);
const crashed = [];
let next = 0;
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (next < todo.length) {
    const t = todo[next++];
    const s = Date.now();
    log(`▶ ${t.name}`);
    try {
      await t.fn();
      log(`✓ ${t.name} (${((Date.now() - s) / 1000).toFixed(1)}s)`);
    } catch (e) {
      crashed.push(`${t.name}: ${e.message.split('\n')[0]}`);
      log(`✗ ${t.name} crashed: ${e.message.split('\n')[0]}`);
    }
  }
}));
await browser.close();
server.close();

console.log('\n── 결과 ──');
let failed = crashed.length;
for (const [k, r] of Object.entries(results)) {
  console.log(`${k}. ${AREAS[k]}: 통과 ${r.pass} · 실패 ${r.fail.length}`);
  for (const f of r.fail) console.log(`     ✗ ${f}`);
  failed += r.fail.length;
}
for (const c of crashed) console.log(`   ✗ 중단: ${c}`);
console.log(`\n${failed ? '실패' : '모두 통과'} · ${((Date.now() - t0) / 1000).toFixed(1)}s · 캡처 ${SHOTS}`);
process.exit(failed ? 1 : 0);
