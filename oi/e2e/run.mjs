// 오이 다섯 개 end to end, several browsers talking over WebRTC: `npm run test:oi` (Firestore and Auth
// emulators). Three players and a watcher in 새싹방: start, play, the watcher finds the room busy in
// the list and joins mid-game, one player's page closes (they go away and the others play for them),
// they come back in the same browser, the game ends on every screen, and a new lobby opens with
// everyone. Meanwhile someone sits alone in 피클방 and leaves; 10 s later the list shows it empty and
// the next person gets a fresh lobby. Last, 혼자 연습하기 against the computers. Screenshots go to oi/e2e/shots/.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { start, until, sleep } from '../../online/e2e/kit.mjs';

const { player, open, shot, log, enter, roomState, close } = await start('oi', fileURLToPath(new URL('./shots/', import.meta.url)));

// If it is this page's turn, play its highest playable card (tap, tap).
async function play(page) {
  const cards = page.locator('.hand.active .h.can');
  if (!(await cards.count())) return;
  await cards.last().click({ timeout: 1500, force: true }).catch(() => {});
  await page.locator('.hand.active .h.picked').click({ timeout: 1500, force: true }).catch(() => {});
}
const round = async (pages, n = 1) => { for (let i = 0; i < n; i++) { for (const p of pages) await play(p); await sleep(200); } };
const status = (p) => p.locator('.status > span').first().textContent();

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
  await until('levels', () => G.locator('[data-level=hard]').count());
  await shot(G, 'levels');
  await G.click('[data-level=hard]');
  await until('six seats', async () => (await G.locator('.seat').count()) === 6, 10000);
  await until('my turn', () => G.locator('.hand.active .h.can').count(), 10000);
  await play(G);
  await until('computers play', async () => (await G.locator('.trick .play .card').count()) >= 3, 15000);
  await shot(G, 'practice');
  log('practice: computers played');
} finally {
  await close();
}
