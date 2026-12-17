// 오이 다섯 개: what each screen shows, and the clocks. Rooms, lobby, links and the shared moves are
// online/room.js. Time running out plays the lowest card: the player's own device after 30 s, or, if
// that device is gone, the next players' devices in turn (the player is then "away").
import { VER, resolve, alive, after, canPlay, topCard } from './engine.js';
import { createRoom, PRACTICE, ROOMS } from '../../online/room.js';
import * as view from './view.js';
import * as screens from '../../online/screens.js';
import { choose, LEVELS } from './bot.js';
import { load as loadFriend } from '../../friends/src/store.js';

const TURN = 30000; // a player's own clock
const AWAY = 10000; // an away player's turn
const STEP = 5000; // each further device waits this much longer before playing for someone
const BREAK = 4000; // the round result stays up this long before the next round's clock runs
const LOST = 20000; // no link at all for this long: "reconnecting"
const MY_TURN = 1500; // "My Turn !" stays up this long
const TAKEN = 2000; // a finished trick stays on the table this long, with who takes it
const DOUBLE_TAP = 400; // two taps on a face-down card within this long play it
const THINK = [700, 1400]; // a computer takes this long (min, max) to play in 혼자 연습하기
// 혼자 연습하기: me and five computers, all on this device (no Firestore, no links).
const COMPUTERS = ['하나', '둘', '셋', '넷', '다섯'].map((a, i) => ({ uid: `bot${i + 1}`, name: `컴퓨터 ${a}` }));

const $app = document.getElementById('app');
const $sheet = document.getElementById('sheet');
const name = loadFriend().name.slice(0, 12);

let sentFor = null; // the move I already answered with an auto
let picked = null;
let note = null;
let myTurnAt = 0; // when my turn last began
let shown = null; // a finished trick still on show: { plays, taker, until }
let covered = (() => { try { return localStorage.getItem('oi-covered') === '1'; } catch { return false; } })();
let peek = null; // the face-down card being held
let lastTap = null; // { i, at } for the double tap
let think = 0; // how long the computer whose turn it is waits
let rulesOpen = false;
let endShown = 0; // round whose result was shown
let endUntil = 0;
let navigated = false; // this visit went into a room (so ‹ can go back in history)
let level = null; // 혼자 연습하기: the computers' level, chosen each time it is opened

const now = () => Date.now();
const secsLeft = (until) => Math.max(0, Math.ceil((until - now()) / 1000));

screens.setGame({
  name: '오이 다섯 개',
  intro: '마지막 트릭을 가져가면 오이를 받아요. 오이 5개면 탈락, 끝까지 남은 한 명이 이겨요.',
  practice: { label: '혼자 연습하기', note: '컴퓨터 5명과 해요. 인터넷이 없어도 돼요.' },
});

const R = createRoom({
  key: 'oi', ver: VER, name, seats: 6,
  resolve: (cur, ms) => resolve(cur.seed, cur.order.map((o) => o.uid), ms),
  isOver: (s) => s.winner !== null,
  onTip,
  onChange: render,
});
const practice = () => R.room === PRACTICE;

// A new move changed the game (was: the game before it, null for a new game).
function onTip(was) {
  const s = R.game.state;
  if (!was) { endShown = 0; shown = null; }
  think = THINK[0] + Math.random() * (THINK[1] - THINK[0]);
  picked = note = null;
  lastTap = null;
  if (s.turn === R.me && was?.state.turn !== R.me) myTurnAt = now();
  // The move that just came in finished a trick: keep its cards up for a moment with who takes it.
  if (was && s.moves && !s.trick.length) {
    const done = s.trickNo === 1 || s.winner !== null ? s.last : s.prev;
    shown = { plays: done.plays, taker: done.taker, until: now() + TAKEN };
  }
  // The move that just came in finished a round: show its result before the next round's clock.
  if (s.last && s.last.round > endShown && (s.winner || (s.trickNo === 1 && !s.trick.length))) {
    endShown = s.last.round;
    endUntil = s.winner ? 0 : now() + BREAK;
  }
}

const roundStart = (s) => s.round > 1 && s.trickNo === 1 && !s.trick.length;
// A pause before the clock runs: the round result, or the finished trick on show.
const pause = (s) => (roundStart(s) ? BREAK : s.moves && !s.trick.length ? TAKEN : 0);
// When the player whose turn it is runs out of time (their own device's clock).
const deadline = (s) => R.tipAt + pause(s) + (s.away[s.turn] ? AWAY : TURN);

// When this device plays the lowest card for the player whose turn it is, or Infinity.
function myDeadline(s) {
  const me = R.me;
  // Not while cut off (or still catching up after opening the page): the others carry on.
  if (!R.synced || s.winner !== null || !alive(s).includes(me) || !R.linked()) return Infinity;
  if (s.turn === me) return deadline(s);
  const others = alive(s).filter((u) => u !== me);
  if (others.every((u) => s.away[u])) return R.tipAt + pause(s) + 800;
  let k = 0;
  for (let u = after(s, s.turn); u !== s.turn; u = after(s, u)) {
    k++;
    if (u === me) break;
  }
  return deadline(s) + STEP * (s.away[s.turn] ? k - 1 : k);
}

function tick() {
  R.tick();
  const s = R.playing() ? R.game?.state : null;
  const t = now();
  if (s && s.winner === null && s.turn && sentFor !== R.game.tip) {
    if (practice() && s.turn !== R.me) {
      if (t >= R.tipAt + pause(s) + think) {
        sentFor = R.game.tip;
        R.send({ kind: 'play', uid: s.turn, by: s.turn, card: choose(s, s.turn, level) }); // a computer's card
      }
    } else if (t >= myDeadline(s)) {
      sentFor = R.game.tip;
      R.send({ kind: 'auto', uid: s.turn });
    }
  }
  render();
}

// ---------- drawing ----------
function roomsScreen() {
  if (R.offline) return screens.roomList(null, '인터넷에 연결되지 않아 방에는 들어갈 수 없어요. 연결되면 자동으로 이어져요.');
  if (!R.rooms) return screens.roomList(null, '방 목록을 불러오는 중…');
  return screens.roomList(R.roomList());
}

function lobbyScreen() {
  const { members, ready, full, wait, canStart } = R.lobby();
  const caption = ready.length < 2 ? '2명부터 시작할 수 있어요. 이 화면을 연 사람은 자동으로 들어와요.'
    : full ? '자리가 다 찼어요. 시작하면 관전할 수 있어요.'
      : wait > 0 ? `다른 사람이 들어올 수 있게 <span class="num">${wait}</span>초 뒤에 켜져요.`
        : '누구든 시작을 누르면 지금 있는 사람으로 시작해요.';
  return screens.lobby({ members, canStart, caption, seats: 6 });
}

function tableScreen() {
  const s = R.game.state;
  const me = R.me;
  const n = R.names();
  const watcher = !R.isPlayer(me);
  const t = now();
  const until = deadline(s);
  const total = s.away[s.turn] ? AWAY : TURN;
  const pct = Math.round(Math.min(1, Math.max(0, (until - t) / total)) * 100);
  const connecting = !R.synced;
  const seats = R.order().map((u) => connecting ? { name: n[u], pending: true } : {
    name: n[u], cukes: s.cukes[u], cards: s.hands[u]?.length ?? 0, me: u === me, turn: u === s.turn,
    t: pct, out: u in s.outAt, away: !!s.away[u], online: R.heardOf(u),
  });
  const showing = shown && t < shown.until && !s.trick.length && !connecting;
  const plays = (showing ? shown.plays : s.trick).map((p) => ({ name: n[p.uid], card: p.card, auto: p.auto }));
  const waiting = [];
  if (s.turn && !connecting && !showing) for (let u = s.turn, i = alive(s).length - s.trick.length; i > 0; i--, u = after(s, u)) waiting.push(n[u]);
  const awayTurn = s.turn && s.away[s.turn] && s.turn !== me;
  const prev = s.prev ? { cards: s.prev.plays.map((p) => p.card), won: s.prev.plays.findIndex((p) => p.uid === s.prev.taker), taker: n[s.prev.taker] } : null;
  const secs = Math.min(total / 1000, secsLeft(until)); // the pause before the clock is not shown
  const top = topCard(s);
  let mine;
  let cls = '';
  let right = '';
  if (connecting && !watcher) {
    mine = '<section class="mine"><div class="turn-line"><h2>연결하는 중이에요</h2></div><p class="howto">다른 기기에서 판을 받아 오면 이어서 해요.</p></section>';
  } else if (watcher || s.outAt[me]) {
    right = view.turnNote(s.turn && !connecting ? n[s.turn] : '', secs);
    mine = s.outAt[me] && practice() ? view.spectate('<b>탈락했어요.</b> 컴퓨터끼리 마저 해요.', '새로 하려면 ‹ 로 나가서 혼자 연습하기를 다시 눌러요.')
      : s.outAt[me] ? view.spectate('<b>탈락했어요.</b> 지금부터 관전 중이에요.')
        : connecting ? view.spectate('참가자에게 연결하는 중이에요.', '이 게임이 끝나면 다음 대기실에 자동으로 들어가요.')
          : R.satIn === R.cur.gameId ? view.spectate('<b>연결이 안 돼 이번 판은 관전해요.</b>')
            : view.spectate('관전 중이라 손패는 보이지 않아요.');
  } else if (!practice() && !R.linked() && t - R.linkedAt > LOST && alive(s).length > 1) {
    cls = 'stale';
    right = '<span class="st-right"><span class="st-turn lost">연결 끊김</span></span>';
    mine = view.lostLine(view.hand(s.hands[me] ?? []));
  } else if (s.turn === me) {
    const hurry = secs <= 10;
    cls = hurry ? 'hurry' : '';
    const howto = s.away[me] ? '자리를 비운 동안 카드가 자동으로 나갔어요. 지금 직접 내면 자리 비움이 풀려요.'
      : hurry ? `곧 가장 낮은 카드${covered ? '' : `(<b>${s.hands[me][0]}</b>)`}가 자동으로 나가요.` : covered ? view.coveredNote : view.howtoTurn(top);
    mine = view.mine({ title: '내 차례', secs, t: pct, note: note ?? howto, covered, leave: !practice(),
      handHtml: view.hand(s.hands[me], { top, active: true, picked, covered, peek }) });
  } else {
    const mineAuto = s.trick.find((p) => p.uid === me)?.auto;
    const title = s.turn ? (awayTurn ? `${view.esc(n[s.turn])} 자리 비움` : `${view.esc(n[s.turn])}의 차례`) : '';
    const text = awayTurn ? `응답이 없어 다른 기기가 대신 냈어요. 이번 차례도 ${secs}초 뒤 가장 낮은 카드가 자동으로 나가요. 직접 내면 풀려요.`
      : mineAuto ? '30초가 지나 가장 낮은 카드가 자동으로 나갔어요.'
        : top ? `지금 최고는 <b>${top}</b>${view.예요(top)}.` : '';
    mine = view.mine({ title, secs: s.turn ? secs : null, note: text, muted: true, covered, leave: !practice(), handHtml: view.hand(s.hands[me] ?? [], { covered, peek }) });
  }
  const myTurn = !connecting && !watcher && s.turn === me && t - myTurnAt < MY_TURN;
  return view.table({ round: s.round, trickNo: s.trickNo, seats, plays, waiting, prev, myTurn,
    top: showing ? shown.plays.findIndex((p) => p.uid === shown.taker) : s.top, taken: showing ? n[shown.taker] : null,
    now: awayTurn ? '10초 뒤<br>자동' : '차례', right, cls, mine });
}

function sheet() {
  if (rulesOpen) return view.rules();
  const s = R.game?.state;
  if (!s) return '';
  const n = R.names();
  if (s.winner !== null) {
    const rest = R.order().filter((u) => u !== s.winner).sort((a, b) => s.outAt[b] - s.outAt[a]);
    const standing = [{ name: n[s.winner], me: s.winner === R.me, note: `오이 ${s.cukes[s.winner]}개` },
      ...rest.map((u) => ({ name: n[u], me: u === R.me, note: `${s.outAt[u]}라운드 탈락` }))];
    return view.gameOver(n[s.winner], s.round, standing, practice() ? view.practiceAgain : view.nextLobby(R.overLeft()));
  }
  if (now() < endUntil && s.last) return view.roundEnd(s.last, n, s.round);
  return '';
}

const drawn = ['', ''];
function render() {
  const cur = R.cur;
  screens.setTitle(practice() ? `혼자 연습하기${level ? ` · ${LEVELS.find((x) => x.id === level).name}` : ''}` : ROOMS.find((x) => x.id === R.room)?.name ?? '오이 다섯 개');
  let main;
  if (!R.room) main = roomsScreen();
  else if (practice()) main = R.game ? tableScreen() : screens.levels(LEVELS);
  else if (R.offline) main = screens.message('온라인에서만 할 수 있어요', '인터넷에 연결되지 않았어요. 인터넷이 연결되면 자동으로 이어져요.');
  else if (R.newer) main = screens.message('새로고침해 주세요', '다른 사람의 게임이 더 새 버전이라 연결할 수 없어요.', '<button class="primary" data-act="reload">새로고침</button>');
  else if (!R.me || !cur) main = screens.message('', '확인하는 중…');
  else if (cur.status === 'lobby') main = lobbyScreen();
  else if (R.gid === cur.gameId && R.game) main = tableScreen();
  else if (R.choice === 'wait') main = screens.waiting(cur.order.map((o) => o.name));
  else main = screens.busy(cur.order.map((o) => o.name));
  const atTable = R.atTable();
  const top = atTable || rulesOpen ? sheet() : '';
  const s = R.game?.state;
  document.body.classList.toggle('my-turn', !!(atTable && s && R.synced && s.turn === R.me && !s.outAt[R.me]));
  if (main !== drawn[0]) { screens.draw($app, main); drawn[0] = main; }
  if (top !== drawn[1]) { screens.draw($sheet, top); drawn[1] = top; }
}
function startPractice() {
  if (level) R.practice([{ uid: R.me || 'me', name }, ...COMPUTERS]);
}

// ---------- taps ----------
document.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  const pick = e.target.closest('[data-room]')?.dataset.room;
  if (pick) { navigated = true; location.hash = pick; }
  else if (act === 'back') {
    if (!R.room) location.href = '../';
    else if (navigated) history.back();
    else location.replace('#');
  }
  else if (act === 'rules') rulesOpen = true;
  else if (act === 'close' && (e.target.dataset.act === 'close')) rulesOpen = false;
  else if (act === 'reload') location.reload();
  else if (act === 'practice') { navigated = true; location.hash = PRACTICE; }
  else if (act === 'level') { level = e.target.closest('[data-level]').dataset.level; startPractice(); }
  else if (act === 'again') startPractice();
  else if (act === 'cover') {
    covered = !covered;
    picked = note = null;
    try { localStorage.setItem('oi-covered', covered ? '1' : '0'); } catch {}
  }
  else if (act === 'watch') R.watch();
  else if (act === 'wait') R.wait();
  else if (act === 'start') R.start();
  else {
    const b = e.target.closest('.hand.active .h');
    const s = R.game?.state;
    const me = R.me;
    if (b && s?.turn === me) {
      const i = Number(b.dataset.i);
      const c = s.hands[me][i];
      const play = () => R.send({ kind: 'play', uid: me, card: c });
      if (covered) {
        // Face down: a double tap plays the card (a single tap does nothing, holding shows it).
        const again = lastTap?.i === i && now() - lastTap.at < DOUBLE_TAP;
        lastTap = again ? null : { i, at: now() };
        if (again) {
          if (canPlay(s, me, c)) play();
          else note = view.cannot(c, topCard(s));
        }
      } else if (!canPlay(s, me, c)) note = view.cannot(c, topCard(s));
      else if (picked === i) play();
      else { picked = i; note = view.picked(c); }
    }
  }
  render();
});

// Holding a face-down card shows it until it is let go.
// The card is turned in place (no redraw), so the taps of a double tap stay on the same button.
document.addEventListener('pointerdown', (e) => {
  const b = covered && e.target.closest('.hand.covered .h');
  if (!b) return;
  peek = Number(b.dataset.i);
  b.classList.add('peek');
});
const letGo = () => {
  peek = null;
  document.querySelectorAll('.hand .h.peek').forEach((b) => b.classList.remove('peek'));
};
for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, letGo);
document.addEventListener('contextmenu', (e) => { if (e.target.closest('.hand.covered')) e.preventDefault(); });

// ---------- start ----------
async function main() {
  render();
  await R.open();
  addEventListener('hashchange', () => { rulesOpen = false; level = null; R.route(startPractice); });
  R.route(startPractice);
  setInterval(tick, 250);
}
main();
