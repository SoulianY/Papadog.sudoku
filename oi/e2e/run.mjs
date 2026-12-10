// 오이 다섯 개 end to end, several browsers talking over WebRTC: `npm run test:oi` (Firestore and Auth
// emulators). Three players and a watcher in 새싹방: start, play, the watcher finds the room busy in
// the list and joins mid-game, one player's page closes (they go away and the others play for them),
// they come back in the same browser, the game ends on every screen, and a new lobby opens with
// everyone. Meanwhile someone sits alone in 피클방 and leaves; 10 s later the list shows it empty and
// the next person gets a fresh lobby. Last, 혼자 연습하기 against the computers. Screenshots go to oi/e2e/shots/.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { extname, join } from 'node:path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('/opt/node22/lib/node_modules/playwright');
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SHOTS = fileURLToPath(new URL('./shots/', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const CONFIG = `export const firebaseConfig = { apiKey: 'demo-key', authDomain: 'demo-papadog.firebaseapp.com', projectId: 'demo-papadog', appId: 'demo' };
export const emulator = { auth: 'http://127.0.0.1:9199', firestore: ['127.0.0.1', 8181] };`;

// The site as GitHub Pages serves it, under /Papadog.sudoku/.
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/Papadog\.sudoku\//, '');
  if (path === '' || path.endsWith('/')) path += 'index.html';
  try {
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
    res.end(await readFile(join(ROOT, path)));
  } catch {
    res.writeHead(404).end();
  }
}).listen(8125);
const URL_ = 'http://localhost:8125/Papadog.sudoku/oi/';

await fetch('http://127.0.0.1:8181/emulator/v1/projects/demo-papadog/databases/(default)/documents', { method: 'DELETE' });
await mkdir(SHOTS, { recursive: true });
const browser = await chromium.launch();
const t0 = Date.now();
const log = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, fn, ms = 30000) {
  for (const t = Date.now(); ; await sleep(300)) {
    if (await fn()) return;
    if (Date.now() - t > ms) throw new Error(`timeout: ${what}`);
  }
}

async function open(ctx, label, hash = '') {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { console.log(`[${label}]`, e.message); process.exitCode = 1; });
  await page.goto(URL_ + hash);
  return page;
}
async function player(label, device = 'iPhone 13') {
  const ctx = await browser.newContext({ ...devices[device], deviceScaleFactor: 1 });
  // Firebase SDK from node_modules (the CDN may be blocked), the app pointed at the emulators.
  await ctx.route('https://www.gstatic.com/firebasejs/**', async (r) => r.fulfill({
    contentType: 'text/javascript', body: await readFile(join(ROOT, 'node_modules/firebase', new URL(r.request().url()).pathname.split('/').pop())),
  }));
  await ctx.route('**/friends/firebase-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CONFIG }));
  await ctx.route('https://cdn.jsdelivr.net/**', (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  return open(ctx, label);
}
// If it is this page's turn, play its highest playable card (tap, tap).
async function play(page) {
  const cards = page.locator('.hand.active .h.can');
  if (!(await cards.count())) return;
  await cards.last().click({ timeout: 1500, force: true }).catch(() => {});
  await page.locator('.hand.active .h.picked').click({ timeout: 1500, force: true }).catch(() => {});
}
async function enter(page, id) {
  await page.locator(`[data-room=${id}]`).click();
  await page.waitForFunction(() => !document.querySelector('.rooms'));
}
const roomState = (page, id) => page.locator(`[data-room=${id}] .rstate`).textContent();
const round = async (pages, n = 1) => { for (let i = 0; i < n; i++) { for (const p of pages) await play(p); await sleep(200); } };
const status = (p) => p.locator('.status > span').first().textContent();
const shot = (p, name) => p.screenshot({ path: `${SHOTS}${name}.png` });

try {
  const A = await player('A'), B = await player('B', 'Galaxy S9+'), C = await player('C');
  await until('room list', () => A.locator('[data-room=sprout]').count());
  await shot(A, 'rooms');
  for (const p of [A, B, C]) await enter(p, 'sprout');
  await until('three in the lobby', async () => (await A.locator('.roster li:not(.empty):not(.pending)').count()) === 3, 40000);
  await shot(A, 'lobby');
  await until('start allowed', () => A.locator('[data-act=start]:not([disabled])').count(), 15000);
  await A.click('[data-act=start]');
  await until('tables', async () => (await Promise.all([A, B, C].map((p) => p.locator('.seats').count()))).every(Boolean), 20000);
  log('started');
  // My turn: "My Turn !" over the seats and a warm page. Then a face-down hand: a double tap plays.
  let P = null;
  await until('a turn', async () => { for (const p of [A, B, C]) if (await p.locator('.hand.active').count()) P = p; return P; });
  await until('My Turn !', () => P.locator('.myturn').count(), 3000);
  assert.ok(await P.evaluate(() => document.body.classList.contains('my-turn')));
  await P.click('[data-act=cover]');
  assert.equal(await P.locator('.hand.covered .h .card:first-child:visible').count(), 0);
  const cards = await P.locator('.hand .h').count();
  await P.locator('.hand.covered .h.can').first().dblclick();
  await until('played face down', async () => (await P.locator('.hand .h').count()) === cards - 1, 5000);
  await P.click('[data-act=cover]');
  await round([A, B, C], 12);
  await shot(B, 'galaxy-table');

  // Someone sits alone in 피클방, then leaves.
  const E = await player('E');
  await until('E room list', () => E.locator('[data-room=pickle]').count());
  await enter(E, 'pickle');
  await until('E in the lobby', () => E.locator('.roster').count(), 20000);

  const D = await player('D');
  await until('sprout busy in the list', async () => (await roomState(D, 'sprout'))?.includes('게임 중 3명'), 20000);
  await until('pickle has one', async () => (await roomState(D, 'pickle'))?.includes('대기 중 1명'), 20000);
  await shot(D, 'rooms-busy');
  await E.context().close();
  const left = Date.now();
  await until('pickle empty in the list', async () => (await roomState(D, 'pickle')) === '빈방', 30000);
  const emptyAfter = (Date.now() - left) / 1000;
  assert.ok(emptyAfter >= 5 && emptyAfter <= 20, `pickle empty after ${emptyAfter}s`);
  log('pickle empty after', emptyAfter.toFixed(0), 's');
  const F = await player('F');
  await until('F room list', () => F.locator('[data-room=pickle]').count());
  await enter(F, 'pickle');
  await until('F alone in a fresh lobby', async () => (await F.locator('.roster li:not(.empty)').count()) === 1, 20000);
  await F.context().close();

  await enter(D, 'sprout');
  await until('busy notice', () => D.locator('[data-act=watch]').count(), 20000);
  await shot(D, 'busy');
  await D.click('[data-act=watch]');
  await until('watcher linked', async () => (await D.locator('.seats').count()) && !(await D.locator('.seat.pending').count()), 30000);
  await sleep(1000);
  assert.equal(await status(D), await status(A));
  await shot(D, 'watch');
  log('watching', await status(D));

  const ctxC = C.context();
  await C.close();
  await until('C away', async () => { await round([A, B]); return A.locator('.seat.away').count(); }, 120000);
  await shot(A, 'away');
  log('C away');
  await round([A, B], 6);

  const C2 = await open(ctxC, 'C2', '#sprout'); // reopened on the room's address
  await until('C back at the table', async () => (await C2.locator('.hand').count()) && !(await C2.locator('.seat.pending').count()), 40000);
  assert.equal(await status(C2), await status(A));
  await until('C plays again', async () => { await round([A, B, C2]); return !(await A.locator('.seat.away').count()); }, 120000);
  log('C back');

  await until('game over', async () => { await round([A, B, C2]); return A.locator('.win-pill').count(); }, 400000);
  const winners = await Promise.all([A, B, C2, D].map((p) => p.locator('.sheet h2').textContent()));
  assert.equal(new Set(winners).size, 1);
  await shot(A, 'over');
  log('winner', winners[0]);
  await until('new lobby with all four', async () => (await A.locator('.roster li:not(.empty):not(.pending)').count()) === 4, 60000);
  log('new lobby');

  // 혼자 연습하기: me and five computers on one device; after my card the computers play theirs.
  const G = await player('G');
  await until('practice button', () => G.locator('[data-act=practice]').count());
  await G.click('[data-act=practice]');
  await until('six seats', async () => (await G.locator('.seat').count()) === 6, 10000);
  await until('my turn', () => G.locator('.hand.active .h.can').count(), 10000);
  await play(G);
  await until('computers play', async () => (await G.locator('.trick .play .card').count()) >= 3, 15000);
  await shot(G, 'practice');
  log('practice: computers played');
} finally {
  await browser.close();
  server.close();
}
