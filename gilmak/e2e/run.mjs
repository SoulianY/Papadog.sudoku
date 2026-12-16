// 길막기 end to end over WebRTC: `npm run test:gm` (Firestore and Auth emulators). Two players in
// 새싹방, where the first answer each phone gets is lost so the link opens only when the offer is
// made again: start, step, a wall, "My Turn !" on the other phone, a watcher joining from the list, a
// minute with no move (the piece steps by itself), then racing to the far row until one wins on
// every screen and a new lobby opens. Last, 혼자하기 against the computer. Screenshots: gilmak/e2e/shots/.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { start, until, sleep } from '../../online/e2e/kit.mjs';

const { player, shot, log, enter, roomState, close } = await start('gilmak', fileURLToPath(new URL('./shots/', import.meta.url)));
const myTurn = (p) => p.locator('.mode .m[data-act=move]:not([disabled])').count();
// Step toward my goal: the target nearest the top of my board.
async function stepUp(p) {
  const targets = p.locator('svg.board circle[r="5"]');
  const n = await targets.count();
  if (!n) return false;
  let best = 0;
  let bestY = Infinity;
  for (let i = 0; i < n; i++) {
    const y = Number(await targets.nth(i).getAttribute('cy'));
    if (y < bestY) { bestY = y; best = i; }
  }
  await targets.nth(best).click({ force: true, timeout: 1500 }).catch(() => {});
  return true;
}
// The first answer to my offer never arrives: like a link that does not come up on mobile data.
const loseFirstAnswer = () => {
  let lost = false;
  const set = RTCPeerConnection.prototype.setRemoteDescription;
  RTCPeerConnection.prototype.setRemoteDescription = function (d) {
    if (d?.type === 'answer' && !lost) { lost = true; return Promise.resolve(); }
    return set.call(this, d);
  };
};
const walls = (p, side) => p.locator(`.side.${side} .wcount b`).textContent();

try {
  const A = await player('A', 'iPhone 13', loseFirstAnswer), B = await player('B', 'Galaxy S9+', loseFirstAnswer);
  for (const p of [A, B]) { await until('room list', () => p.locator('[data-room=sprout]').count()); await enter(p, 'sprout'); }
  await until('two in the lobby', async () => (await A.locator('.roster li:not(.empty):not(.pending)').count()) === 2, 60000);
  log('linked after the lost answer');
  await shot(A, 'lobby');
  await until('start allowed', () => A.locator('[data-act=start]:not([disabled])').count(), 15000);
  await A.click('[data-act=start]');
  await until('boards', async () => (await A.locator('svg.board').count()) && (await B.locator('svg.board').count()), 20000);
  let [P, Q] = (await myTurn(A)) ? [A, B] : [B, A];
  await until('My Turn ! for the first player', () => P.locator('.myturn').count(), 3000);
  log('started');

  await stepUp(P);
  await until('turn passes', () => myTurn(Q), 10000);
  await until('My Turn ! on the other phone', () => Q.locator('.myturn').count(), 3000);
  // Q puts down a wall in front of P.
  await Q.click('[data-act=wall]');
  const box = await Q.locator('svg.board').boundingBox();
  await Q.mouse.click(box.x + box.width * 0.45, box.y + box.height * 0.82);
  await sleep(500);
  await shot(Q, 'wall');
  await Q.click('[data-act=place]');
  await until('the wall reaches the other phone', async () => (await walls(P, 'opp')) === '9', 10000);
  assert.equal(await walls(Q, 'me'), '9');
  log('wall placed');

  const W = await player('W');
  await until('busy in the list', async () => (await roomState(W, 'sprout'))?.includes('게임 중'), 20000);
  await enter(W, 'sprout');
  await W.click('[data-act=watch]');
  await until('watcher sees the board', () => W.locator('svg.board').count(), 30000);
  log('watching');

  // Nobody moves for a minute: P's piece steps by itself.
  const before = await P.locator('svg.board').innerHTML();
  await until('auto step after a minute', async () => (await myTurn(Q)) && (await P.locator('svg.board').innerHTML()) !== before, 80000);
  log('auto step');

  [P, Q] = [Q, P];
  for (let i = 0; i < 60 && !(await A.locator('.clock.end').count()); i++) {
    for (const p of [A, B]) if (await myTurn(p)) await stepUp(p);
    await sleep(300);
  }
  await until('winner on both', async () => (await A.locator('.clock.end').count()) && (await B.locator('.clock.end').count()), 20000);
  const ends = await Promise.all([A, B].map((p) => p.locator('.clock.end b').textContent()));
  assert.deepEqual(ends.sort(), ['이겼어요', '졌어요']);
  await shot(A, 'end');
  log('over', ends);
  await until('new lobby', async () => (await A.locator('.roster').count()) && (await B.locator('.roster').count()), 30000);
  log('new lobby');

  const G = await player('G');
  await until('practice button', () => G.locator('[data-act=practice]').count());
  await G.click('[data-act=practice]');
  await until('levels', () => G.locator('[data-level=hard]').count());
  await shot(G, 'levels');
  await G.click('[data-level=hard]');
  await until('my turn', () => myTurn(G), 10000);
  await stepUp(G);
  await until('computer moved', () => myTurn(G), 10000);
  await shot(G, 'practice');
  log('practice: computer moved');
} finally {
  await close();
}
