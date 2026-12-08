// 오이 다섯 개 end to end, several browsers talking over WebRTC: `npm run test:oi` (Firestore and Auth
// emulators). Three players and a watcher: start, play, the watcher joins mid-game, one player's
// page closes (they go away and the others play for them), they come back in the same browser, the
// game ends on every screen, and a new lobby opens with everyone. Screenshots go to oi/e2e/shots/.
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

async function open(ctx, label) {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { console.log(`[${label}]`, e.message); process.exitCode = 1; });
  await page.goto(URL_);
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
const round = async (pages, n = 1) => { for (let i = 0; i < n; i++) { for (const p of pages) await play(p); await sleep(200); } };
const status = (p) => p.locator('.status > span').first().textContent();
const shot = (p, name) => p.screenshot({ path: `${SHOTS}${name}.png` });

try {
  const A = await player('A'), B = await player('B', 'Galaxy S9+'), C = await player('C');
  await until('three in the lobby', async () => (await A.locator('.roster li:not(.empty):not(.pending)').count()) === 3, 40000);
  await shot(A, 'lobby');
  await until('start allowed', () => A.locator('[data-act=start]:not([disabled])').count(), 15000);
  await A.click('[data-act=start]');
  await until('tables', async () => (await Promise.all([A, B, C].map((p) => p.locator('.seats').count()))).every(Boolean), 20000);
  log('started');
  await round([A, B, C], 12);
  await shot(B, 'galaxy-table');

  const D = await player('D');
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

  const C2 = await open(ctxC, 'C2');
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
} finally {
  await browser.close();
  server.close();
}
