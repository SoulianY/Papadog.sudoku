// 오이 다섯 개: who sees what, and the clocks. The page opens on six rooms; in a room, everyone lands
// on its one table: the lobby if it is open, otherwise a choice to watch the game in progress or wait
// for the next. A room nobody has marked "people are here" for 10 s is empty, and the next person to
// come in starts it afresh.
// Players and watchers link up directly (mesh.js); every device works the table out from the same
// moves (engine.js). Time running out plays the lowest card: the player's own device after 30 s, or,
// if that device is gone, the next players' devices in turn (the player is then "away").
import { VER, resolve, alive, after, canPlay, topCard } from './engine.js';
import * as lobby from './lobby.js';
import { Mesh } from './mesh.js';
import * as view from './view.js';
import { choose } from './bot.js';
import { configured } from '../../friends/src/cloud.js';
import { load as loadFriend } from '../../friends/src/store.js';

const TURN = 30000; // a player's own clock
const AWAY = 10000; // an away player's turn
const STEP = 5000; // each further device waits this much longer before playing for someone
const BREAK = 4000; // the round result stays up this long before the next round's clock runs
const OVER = 10000; // the winner stays up this long, then a new lobby opens
const BEAT = 5000; // someone in a room marks "people are here" this often
const EMPTY = 10000; // a room nobody marked for this long is empty
const PROBE = 8000; // inside an unmarked room with no link for this long: everyone else is gone
const HEARD = 12000; // a device not heard from for this long is shown as gone
const LOST = 20000; // no link at all for this long: "reconnecting"
const LOCK = 5000; // a new lobby cannot start for this long, so people can come in
const MY_TURN = 1500; // "My Turn !" stays up this long
const TAKEN = 2000; // a finished trick stays on the table this long, with who takes it
const DOUBLE_TAP = 400; // two taps on a face-down card within this long play it
const THINK = [700, 1400]; // a computer takes this long (min, max) to play in 혼자 연습하기

// 혼자 연습하기: me and five computers, all on this device (no Firestore, no links).
const PRACTICE = 'practice';
const COMPUTERS = ['하나', '둘', '셋', '넷', '다섯'].map((a, i) => ({ uid: `bot${i + 1}`, name: `컴퓨터 ${a}` }));

const $app = document.getElementById('app');
const $sheet = document.getElementById('sheet');
const name = loadFriend().name.slice(0, 12);

let me = null;
let room = null; // a room id, PRACTICE, or null for the room list // the room I am in (null: the room list)
let rooms; // the room list: { id → document }
let roomsUnsub = null;
let tableUnsub = null;
let navigated = false; // this visit went into a room (so ‹ can go back in history)
let enteredAt = 0;
let cur; // the room's document (undefined until the first answer, null if there is none)
let offline = false;
let gid = null; // the room I am linked into
let mesh = null;
let unsubs = [];
let called = new Set();
let peers = []; // lobby room entries
let choice = null; // for a game in progress: 'watch' | 'wait'
let satIn = null; // the lobby I was in (so a game started without me means "watch this one")
const moves = new Map();
let game = null; // { state, chain, tip }
let synced = false; // I have the game's moves (I was there at the start, or a device sent them)
let tipAt = 0; // when the last move arrived
let sentFor = null; // the move I already answered with an auto
const heard = new Map(); // uid → last message time
let hellos = 0;
let helloAt = 0;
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
let overAt = 0;
let newer = false;
let linkedAt = Date.now();
const once = new Set(); // table writes already tried (by key)

const now = () => Date.now();
const ms = (t) => (t?.toMillis ? t.toMillis() : 0);
const order = () => (cur?.order ?? []).map((o) => o.uid);
const names = () => Object.fromEntries((cur?.order ?? []).map((o) => [o.uid, o.name]));
const playing = () => cur?.status === 'playing';
const isPlayer = (u) => playing() && order().includes(u);
const heardOf = (u) => u === me || now() - (heard.get(u) ?? 0) < HEARD;
const tryOnce = (key, fn) => { if (!once.has(key)) { once.add(key); fn().catch(() => once.delete(key)); } };

// ---------- links ----------
// Who offers: a watcher to a player; between two players (or in the lobby) the larger uid.
const shouldCall = (u) => (playing() ? (isPlayer(me) ? isPlayer(u) && me > u : isPlayer(u)) : me > u);
function callOnce(u) {
  if (u === me || called.has(u) || mesh.linked().includes(u) || !shouldCall(u)) return;
  called.add(u);
  mesh.call(u).catch(() => {});
}

function enterRoom(g) {
  leaveRoom();
  gid = g;
  enteredAt = now();
  mesh = new Mesh({
    signal: { offer: (to, sdp) => lobby.offer(g, to, sdp), answer: (from, sdp, n) => lobby.answer(g, from, sdp, n) },
    onMessage,
    onOpen(u) {
      linkedAt = now();
      heard.set(u, now());
      mesh.to(u, { t: 's', moves: [...moves.values()] });
      hello();
      render();
    },
    onDrop(u) {
      if (shouldCall(u)) mesh.call(u).catch(() => {}); // once per loss; the link waits for an answer
      render();
    },
  });
  unsubs.push(lobby.watchSignals(g, (doc) => mesh?.onSignal(doc, me).catch(() => {})));
}

function leaveRoom() {
  unsubs.forEach((u) => u());
  unsubs = [];
  mesh?.close();
  mesh = null;
  gid = null;
  called = new Set();
  peers = [];
  moves.clear();
  heard.clear();
  game = null;
  synced = false;
  sentFor = null;
  picked = note = null;
}

function hello() {
  helloAt = now();
  mesh?.broadcast({ id: `h:${me}:${hellos++}`, t: 'h', uid: me, name, ver: VER });
}

function onMessage(msg) {
  if (msg.t === 'h') {
    heard.set(msg.uid, now());
    if (msg.ver > VER) newer = true;
  } else if (msg.t === 'm') {
    heard.set(msg.m.by, now());
    addMove(msg.m, false);
  } else if (msg.t === 's') {
    synced = true;
    for (const m of msg.moves) addMove(m, true);
  }
  render();
}

function addMove(m, pass) {
  if (moves.has(m.id)) return;
  moves.set(m.id, m);
  if (pass) mesh?.broadcast({ id: `m:${m.id}`, t: 'm', m });
  recompute();
}

function send(kind, uid, card, by = me) {
  const m = { id: crypto.randomUUID(), parent: game.tip, kind, uid, by, ...(kind === 'play' ? { card } : {}) };
  moves.set(m.id, m);
  mesh?.broadcast({ id: `m:${m.id}`, t: 'm', m });
  recompute();
}

// ---------- the game ----------
function recompute() {
  if (!playing()) return;
  const before = game?.tip;
  const wasTurn = game?.state.turn;
  game = resolve(cur.seed, order(), [...moves.values()]);
  if (game.tip === before) return;
  tipAt = now();
  think = THINK[0] + Math.random() * (THINK[1] - THINK[0]);
  picked = note = null;
  lastTap = null;
  const s = game.state;
  if (s.turn === me && wasTurn !== me) myTurnAt = now();
  // The move that just came in finished a trick: keep its cards up for a moment with who takes it.
  if (before !== undefined && s.moves && !s.trick.length) {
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
const deadline = (s) => tipAt + pause(s) + (s.away[s.turn] ? AWAY : TURN);

// When this device plays the lowest card for the player whose turn it is, or Infinity.
function myDeadline(s) {
  // Not while cut off (or still catching up after opening the page): the others carry on.
  if (!synced || s.winner !== null || !alive(s).includes(me) || (room !== PRACTICE && !mesh?.linked().length)) return Infinity;
  if (s.turn === me) return deadline(s);
  const others = alive(s).filter((u) => u !== me);
  if (others.every((u) => s.away[u])) return tipAt + pause(s) + 800;
  let k = 0;
  for (let u = after(s, s.turn); u !== s.turn; u = after(s, u)) {
    k++;
    if (u === me) break;
  }
  return deadline(s) + STEP * (s.away[s.turn] ? k - 1 : k);
}

function tick() {
  const t = now();
  if (mesh && t - helloAt > 5000) hello();
  if (mesh?.linked().length) linkedAt = t;
  if (room && room !== PRACTICE && cur) {
    const g = cur.gameId;
    const since = t - ms(cur.aliveAt);
    if (mesh && gid === g) {
      // "People are here", with how many: the device with the smallest uid among those present, or
      // the next ones a little later if it has gone quiet.
      const present = [me, ...[...heard.keys()].filter((u) => u !== me && heardOf(u))].sort();
      const rank = present.indexOf(me);
      if (since > BEAT + rank * 1500 || (rank === 0 && present.length !== cur.count && since > 1500)) {
        tryOnce(`beat:${g}:${ms(cur.aliveAt)}:${present.length}`, () => lobby.beat(room, g, present.length));
      }
    }
    // Nobody marked the room for 10 s and nobody answers: start it afresh.
    if (since > EMPTY && !mesh?.linked().length && (gid !== g || t - enteredAt > PROBE)) {
      tryOnce(`empty:${g}`, () => lobby.openLobby(room, g));
    }
  }
  if (cur?.status === 'playing') {
    const g = cur.gameId;
    const s = game?.state;
    if (room === PRACTICE && s?.winner === null && s.turn !== me && sentFor !== game.tip && t >= tipAt + pause(s) + think) {
      sentFor = game.tip;
      send('play', s.turn, choose(s, s.turn), s.turn); // a computer's card
    } else if (s && s.winner === null && s.turn && sentFor !== game.tip && t >= myDeadline(s)) {
      sentFor = game.tip;
      send('auto', s.turn);
    }
    if (s?.winner != null && room !== PRACTICE) {
      overAt ||= t;
      if (t - overAt > OVER) tryOnce(`over:${g}`, () => lobby.openLobby(room, g));
    }
  }
  render();
}

// ---------- the table document ----------
function onTable(doc) {
  if (doc === undefined) { offline = true; render(); return; }
  offline = false;
  const was = cur;
  cur = doc;
  if (!doc) { tryOnce(`first:${room}`, () => lobby.openLobby(room, null)); render(); return; }
  if (was?.gameId !== doc.gameId) {
    leaveRoom();
    choice = null;
    overAt = 0;
    endShown = 0;
  }
  if (doc.status === 'lobby') {
    if (gid !== doc.gameId) {
      enterRoom(doc.gameId);
      satIn = doc.gameId;
      lobby.join(doc.gameId, name).catch(() => {});
      unsubs.push(lobby.watchPeers(doc.gameId, (list) => {
        peers = list;
        if (list.some((p) => p.ver > VER)) newer = true;
        for (const p of list) if (p.ver === VER) callOnce(p.uid);
        render();
      }));
    }
  } else if (isPlayer(me) || choice === 'watch' || satIn === doc.gameId) {
    if (gid === doc.gameId && was?.status === 'lobby') synced = true; // here from the first move
    if (gid !== doc.gameId) enterRoom(doc.gameId);
    for (const u of order()) callOnce(u);
    recompute();
  } else if (gid) {
    leaveRoom();
  }
  render();
}

// ---------- drawing ----------
function lobbyScreen() {
  const t = now();
  const list = peers.filter((p) => p.ver === VER && (p.uid === me || heardOf(p.uid) || t - ms(p.at) < EMPTY))
    .sort((a, b) => ms(a.at) - ms(b.at) || (a.uid < b.uid ? -1 : 1));
  if (!list.some((p) => p.uid === me)) list.push({ uid: me, name });
  const members = list.map((p) => ({ uid: p.uid, name: p.name, me: p.uid === me, pending: !heardOf(p.uid) }));
  const ready = members.filter((m) => !m.pending);
  const full = members.findIndex((m) => m.me) >= 6;
  const wait = Math.ceil((ms(cur.at) + LOCK - t) / 1000);
  const caption = ready.length < 2 ? '2명부터 시작할 수 있어요. 이 화면을 연 사람은 자동으로 들어와요.'
    : full ? '자리가 다 찼어요. 시작하면 관전할 수 있어요.'
      : wait > 0 ? `다른 사람이 들어올 수 있게 <span class="num">${wait}</span>초 뒤에 켜져요.`
        : '누구든 시작을 누르면 지금 있는 사람으로 시작해요.';
  lobbyScreen.ready = ready;
  return view.lobby({ members, canStart: ready.length >= 2 && !full && wait <= 0, caption });
}

const secsLeft = (until) => Math.max(0, Math.ceil((until - now()) / 1000));

function tableScreen() {
  const s = game.state;
  const n = names();
  const watcher = !isPlayer(me);
  const t = now();
  const linked = mesh?.linked().length > 0;
  const until = deadline(s);
  const total = s.away[s.turn] ? AWAY : TURN;
  const pct = Math.round(Math.min(1, Math.max(0, (until - t) / total)) * 100);
  const connecting = !synced;
  const seats = order().map((u) => connecting ? { name: n[u], pending: true } : {
    name: n[u], cukes: s.cukes[u], cards: s.hands[u]?.length ?? 0, me: u === me, turn: u === s.turn,
    t: pct, out: u in s.outAt, away: !!s.away[u], online: room === PRACTICE || heardOf(u),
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
    mine = s.outAt[me] && room === PRACTICE ? view.spectate('<b>탈락했어요.</b> 컴퓨터끼리 마저 해요.', '새로 하려면 ‹ 로 나가서 혼자 연습하기를 다시 눌러요.')
      : s.outAt[me] ? view.spectate('<b>탈락했어요.</b> 지금부터 관전 중이에요.')
      : connecting ? view.spectate('참가자에게 연결하는 중이에요.', '이 게임이 끝나면 다음 대기실에 자동으로 들어가요.')
        : satIn === cur.gameId ? view.spectate('<b>연결이 안 돼 이번 판은 관전해요.</b>')
          : view.spectate('관전 중이라 손패는 보이지 않아요.');
  } else if (room !== PRACTICE && !linked && t - linkedAt > LOST && alive(s).length > 1) {
    cls = 'stale';
    right = '<span class="st-right"><span class="st-turn lost">연결 끊김</span></span>';
    mine = view.lostLine(view.hand(s.hands[me] ?? []));
  } else if (s.turn === me) {
    const hurry = secs <= 10;
    cls = hurry ? 'hurry' : '';
    const howto = s.away[me] ? '자리를 비운 동안 카드가 자동으로 나갔어요. 지금 직접 내면 자리 비움이 풀려요.'
      : hurry ? `곧 가장 낮은 카드${covered ? '' : `(<b>${s.hands[me][0]}</b>)`}가 자동으로 나가요.` : covered ? view.coveredNote : view.howtoTurn(top);
    mine = view.mine({ title: '내 차례', secs, t: pct, note: note ?? howto, covered, leave: room !== PRACTICE,
      handHtml: view.hand(s.hands[me], { top, active: true, picked, covered, peek }) });
  } else {
    const mineAuto = s.trick.find((p) => p.uid === me)?.auto;
    const title = s.turn ? (awayTurn ? `${view.esc(n[s.turn])} 자리 비움` : `${view.esc(n[s.turn])}의 차례`) : '';
    const text = awayTurn ? `응답이 없어 다른 기기가 대신 냈어요. 이번 차례도 ${secs}초 뒤 가장 낮은 카드가 자동으로 나가요. 직접 내면 풀려요.`
      : mineAuto ? '30초가 지나 가장 낮은 카드가 자동으로 나갔어요.'
        : top ? `지금 최고는 <b>${top}</b>${view.예요(top)}.` : '';
    mine = view.mine({ title, secs: s.turn ? secs : null, note: text, muted: true, covered, leave: room !== PRACTICE, handHtml: view.hand(s.hands[me] ?? [], { covered, peek }) });
  }
  const myTurn = !connecting && !watcher && s.turn === me && t - myTurnAt < MY_TURN;
  return view.table({ round: s.round, trickNo: s.trickNo, seats, plays, waiting, prev, myTurn,
    top: showing ? shown.plays.findIndex((p) => p.uid === shown.taker) : s.top, taken: showing ? n[shown.taker] : null,
    now: awayTurn ? '10초 뒤<br>자동' : '차례', right, cls, mine });
}

function sheet() {
  if (rulesOpen) return view.rules();
  const s = game?.state;
  if (!s) return '';
  const n = names();
  if (s.winner !== null) {
    const rest = order().filter((u) => u !== s.winner).sort((a, b) => s.outAt[b] - s.outAt[a]);
    const standing = [{ name: n[s.winner], me: s.winner === me, note: `오이 ${s.cukes[s.winner]}개` },
      ...rest.map((u) => ({ name: n[u], me: u === me, note: `${s.outAt[u]}라운드 탈락` }))];
    return view.gameOver(n[s.winner], s.round, standing,
      room === PRACTICE ? view.practiceAgain : view.nextLobby(secsLeft((overAt || now()) + OVER)));
  }
  if (now() < endUntil && s.last) return view.roundEnd(s.last, n, s.round);
  return '';
}

function roomsScreen() {
  if (offline) return view.roomList(null, '인터넷에 연결되지 않아 방에는 들어갈 수 없어요. 연결되면 자동으로 이어져요.');
  if (!rooms) return view.roomList(null, '방 목록을 불러오는 중…');
  return view.roomList(lobby.ROOMS.map(({ id, name: rn }) => {
    const d = rooms[id];
    const empty = !d || now() - ms(d.aliveAt) > EMPTY || !d.count;
    return { id, name: rn, empty, state: empty ? '빈방' : `${d.status === 'lobby' ? '대기 중' : '게임 중'} <span class="num">${d.count}</span>명` };
  }));
}

function startPractice() {
  leaveRoom();
  me ||= 'me'; // works without signing in
  cur = { gameId: `practice-${now()}`, status: 'playing', seed: crypto.getRandomValues(new Uint32Array(1))[0] | 0,
    order: [{ uid: me, name }, ...COMPUTERS] };
  synced = true;
  endShown = 0;
  shown = null;
  recompute();
}

// Into the room in the address (#sprout, #practice), or the room list.
function route() {
  const id = location.hash.slice(1);
  const r = id === PRACTICE ? { id, name: '혼자 연습하기' } : lobby.ROOMS.find((x) => x.id === id);
  if ((r?.id ?? null) === room && (room || roomsUnsub)) return;
  tableUnsub?.();
  roomsUnsub?.();
  tableUnsub = roomsUnsub = null;
  leaveRoom();
  cur = undefined;
  choice = satIn = null;
  rulesOpen = false;
  room = r?.id ?? null;
  view.setTitle(r?.name ?? '오이 다섯 개');
  if (room === PRACTICE) startPractice();
  else if (offline) { /* the screen says so */ }
  else if (room) tableUnsub = lobby.watchTable(room, onTable);
  else {
    roomsUnsub = lobby.watchRooms((d) => {
      offline = d === undefined;
      if (d) rooms = d;
      render();
    });
  }
  render();
}

let drawn = ['', ''];
function render() {
  let main;
  if (!room) main = roomsScreen();
  else if (room === PRACTICE) main = tableScreen();
  else if (offline) main = view.message('온라인에서만 할 수 있어요', '인터넷에 연결되지 않았어요. 인터넷이 연결되면 자동으로 이어져요.');
  else if (newer) main = view.message('새로고침해 주세요', '다른 사람의 게임이 더 새 버전이라 연결할 수 없어요.', '<button class="primary" data-act="reload">새로고침</button>');
  else if (!me) main = view.message('', '확인하는 중…');
  else if (!cur) main = view.message('', '확인하는 중…');
  else if (cur.status === 'lobby') main = lobbyScreen();
  else if (gid === cur.gameId && game) main = tableScreen();
  else if (choice === 'wait') main = view.waiting(cur.order.map((o) => o.name));
  else main = view.busy(cur.order.map((o) => o.name));
  const atTable = room === PRACTICE || (room && gid === cur?.gameId);
  const top = atTable || rulesOpen ? sheet() : '';
  const s = game?.state;
  document.body.classList.toggle('my-turn', !!(atTable && s && synced && s.turn === me && !s.outAt[me]));
  if (main !== drawn[0]) { view.draw($app, main); drawn[0] = main; }
  if (top !== drawn[1]) { view.draw($sheet, top); drawn[1] = top; }
}

// ---------- taps ----------
document.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  const pick = e.target.closest('[data-room]')?.dataset.room;
  if (pick) { navigated = true; location.hash = pick; }
  else if (act === 'back') {
    if (!room) location.href = '../';
    else if (navigated) history.back();
    else location.replace('#');
  }
  else if (act === 'rules') rulesOpen = true;
  else if (act === 'close' && (e.target.dataset.act === 'close')) rulesOpen = false;
  else if (act === 'reload') location.reload();
  else if (act === 'practice') { navigated = true; location.hash = PRACTICE; }
  else if (act === 'again') startPractice();
  else if (act === 'cover') {
    covered = !covered;
    picked = note = null;
    try { localStorage.setItem('oi-covered', covered ? '1' : '0'); } catch {}
  }
  else if (act === 'watch') { choice = 'watch'; onTable(cur); }
  else if (act === 'wait') { choice = 'wait'; onTable(cur); }
  else if (act === 'start') {
    const players = (lobbyScreen.ready ?? []).slice(0, 6).map(({ uid, name: nm }) => ({ uid, name: nm }));
    lobby.startGame(room, cur.gameId, players).catch(() => {});
  } else {
    const b = e.target.closest('.hand.active .h');
    const s = game?.state;
    if (b && s?.turn === me) {
      const i = Number(b.dataset.i);
      const c = s.hands[me][i];
      if (covered) {
        // Face down: a double tap plays the card (a single tap does nothing, holding shows it).
        const again = lastTap?.i === i && now() - lastTap.at < DOUBLE_TAP;
        lastTap = again ? null : { i, at: now() };
        if (again) {
          if (canPlay(s, me, c)) send('play', me, c);
          else note = view.cannot(c, topCard(s));
        }
      } else if (!canPlay(s, me, c)) note = view.cannot(c, topCard(s));
      else if (picked === i) send('play', me, c);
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
  if (!configured()) offline = true;
  else {
    try {
      me = await lobby.open();
    } catch {
      offline = true;
      addEventListener('online', () => location.reload(), { once: true });
    }
  }
  addEventListener('hashchange', route);
  route();
  setInterval(tick, 250);
}
main();
