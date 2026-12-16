// What the end-to-end runs of the games played together share: the site served as GitHub Pages
// serves it (under /Papadog.sudoku/), browsers whose Firebase SDK comes from node_modules (the CDN may
// be blocked) and that talk to the Firestore and Auth emulators, and a few helpers.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { extname, join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('/opt/node22/lib/node_modules/playwright');
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const CONFIG = `export const firebaseConfig = { apiKey: 'demo-key', authDomain: 'demo-papadog.firebaseapp.com', projectId: 'demo-papadog', appId: 'demo' };
export const emulator = { auth: 'http://127.0.0.1:9199', firestore: ['127.0.0.1', 8181] };`;

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function until(what, fn, ms = 30000) {
  for (const t = Date.now(); ; await sleep(300)) {
    if (await fn()) return;
    if (Date.now() - t > ms) throw new Error(`timeout: ${what}`);
  }
}

// game: the folder ('oi'); shots: where screenshots go. Returns { player, open, shot, log, close }.
export async function start(game, shots) {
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
  const url = `http://localhost:8125/Papadog.sudoku/${game}/`;
  await fetch('http://127.0.0.1:8181/emulator/v1/projects/demo-papadog/databases/(default)/documents', { method: 'DELETE' });
  await mkdir(shots, { recursive: true });
  const browser = await chromium.launch();
  const t0 = Date.now();

  async function open(ctx, label, hash = '') {
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { console.log(`[${label}]`, e.message); process.exitCode = 1; });
    await page.goto(url + hash);
    return page;
  }
  // init: a script run in the page before the game (to break something on purpose).
  async function player(label, device = 'iPhone 13', init = null) {
    const ctx = await browser.newContext({ ...devices[device], deviceScaleFactor: 1 });
    if (init) await ctx.addInitScript(init);
    await ctx.route('https://www.gstatic.com/firebasejs/**', async (r) => r.fulfill({
      contentType: 'text/javascript', body: await readFile(join(ROOT, 'node_modules/firebase', new URL(r.request().url()).pathname.split('/').pop())),
    }));
    await ctx.route('**/friends/firebase-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: CONFIG }));
    await ctx.route('https://cdn.jsdelivr.net/**', (r) => r.fulfill({ contentType: 'text/css', body: '' }));
    return open(ctx, label);
  }
  return {
    player,
    open,
    shot: (p, name) => p.screenshot({ path: join(shots, `${name}.png`) }),
    log: (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)}s`, ...a),
    // Into a room from the list.
    enter: async (page, id) => {
      await page.locator(`[data-room=${id}]`).click();
      await page.waitForFunction(() => !document.querySelector('.rooms'));
    },
    roomState: (page, id) => page.locator(`[data-room=${id}] .rstate`).textContent(),
    close: async () => { await browser.close(); server.close(); },
  };
}
