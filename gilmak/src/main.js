// 길막기: what each screen shows, the one-minute clock, and moving or putting down walls. Rooms,
// lobby, links and the shared moves are online/room.js. Time running out steps the piece one square
// along its shortest way: the player's own device after a minute, or, if that device is gone, the
// other player's device (the player is then "away" and gets 10 s a turn until they play themselves).
import { VER, resolve, steps, wallFits, wallTrouble, other } from './engine.js';
import { createRoom, PRACTICE, ROOMS } from '../../online/room.js';
import * as screens from '../../online/screens.js';
import * as view from './view.js';
import { choose, LEVELS } from './bot.js';
import { load as loadFriend } from '../../friends/src/store.js';

const TURN = 60000; // a move's clock
const AWAY = 10000; // an away player's turn
const STEP = 5000; // the other device waits this much longer before moving for someone
const LOST = 20000; // no link at all for this long: "reconnecting"
const MY_TURN = 1500; // "My Turn !" stays up this long
const GUARD = 400; // taps on [여기 놓기] this soon after it appears are ignored (no double-tap accidents)
const THINK = [600, 1200]; // the computer takes this long (min, max) to move
const CPU = { uid: 'cpu', name: '컴퓨터' };

const $app = document.getElementById('app');
const $sheet = document.getElementById('sheet');
const name = loadFriend().name.slice(0, 12);

screens.setGame({
  name: '길막기',
  intro: '말을 맞은편 끝줄까지 먼저 보내면 이겨요. 벽으로 상대의 길을 돌아가게 만들어요.',
  practice: { label: '혼자하기', note: '컴퓨터와 해요. 인터넷이 없어도 돼요.' },
});

let sentFor = null; // the move I already answered with an auto
let mode = 'move'; // 'move' | 'wall'
let preview = null; // the wall being placed, in engine squares: { r, c, o }
let previewAt = 0;
let myTurnAt = 0;
let lowBuzz = null; // the move at which I was buzzed for the last 10 s
let think = 0;
let rulesOpen = false;
let navigated = false;
let level = null; // 혼자하기: the computer's level, chosen each time 혼자하기 is opened

const now = () => Date.now();
const R = createRoom({
  key: 'gm', ver: VER, name, seats: 2,
  resolve: (cur, ms) => resolve(cur.seed, cur.order.map((o) => o.uid), ms),
  isOver: (s) => s.winner !== null,
  onTip,
  onChange: render,
});
const practice = () => R.room === PRACTICE;

function onTip(was) {
  const s = R.game.state;
  think = THINK[0] + Math.random() * (THINK[1] - THINK[0]);
  mode = 'move';
  preview = null;
  if (s.turn === R.me && was?.state.turn !== R.me && R.synced) {
    myTurnAt = now();
    navigator.vibrate?.(200); // not on iPhone: Safari has no vibration
  }
}

// When the player whose turn it is runs out of time (their own device's clock).
const deadline = (s) => R.tipAt + (s.away[s.turn] ? AWAY : TURN);
// When this device moves for the player whose turn it is (the other player's device waits a little
// longer, and only for a player who is gone), or Infinity.
function myDeadline(s) {
  if (!R.synced || s.winner !== null || !R.isPlayer(R.me) || !R.linked()) return Infinity;
  if (s.turn === R.me) return deadline(s);
  return deadline(s) + (s.away[s.turn] ? 0 : STEP);
}

function tick() {
  R.tick();
  const s = R.playing() ? R.game?.state : null;
  const t = now();
  if (s && s.winner === null && s.turn && sentFor !== R.game.tip) {
    if (practice() && s.turn === CPU.uid) {
      if (t >= R.tipAt + think) {
        sentFor = R.game.tip;
        R.send({ kind: 'play', uid: CPU.uid, by: CPU.uid, ...choose(s, CPU.uid, level) });
      }
    } else if (t >= myDeadline(s)) {
      sentFor = R.game.tip;
      R.send({ kind: 'auto', uid: s.turn });
    }
    // A short buzz when 10 s are left on my move.
    if (s.turn === R.me && deadline(s) - t < 10000 && lowBuzz !== R.game.tip) {
      lowBuzz = R.game.tip;
      navigator.vibrate?.(80);
    }
  }
  render();
}

// ---------- the board as I see it ----------
// I see my own goal row at the top: the second player (by the draw) sees the board turned round.
// Watchers see it as the first player does.
const flipped = () => R.game?.state.order[1] === R.me;
const sq = ([r, c]) => (flipped() ? [8 - r, 8 - c] : [r, c]);
const wl = (w) => (flipped() ? { ...w, r: 7 - w.r, c: 7 - w.c } : w);
const meUid = () => (R.isPlayer(R.me) ? R.me : R.game.state.order[0]);

function gameScreen() {
  const s = R.game.state;
  const n = R.names();
  const mine = meUid();
  const them = other(s, mine);
  const player = R.isPlayer(R.me);
  const t = now();
  const myTurn = player && s.turn === R.me && R.synced;
  const total = s.away[s.turn] ? AWAY : TURN;
  const left = Math.min(total, Math.max(0, deadline(s) - t));
  const secs = Math.ceil(left / 1000);
  const low = secs <= 10;
  const label = (u) => (u === R.me ? '나' : n[u]);
  const connecting = !R.synced;
  const lost = !practice() && player && !R.linked() && t - R.linkedAt > LOST;

  const trouble = preview ? wallTrouble(s, preview, R.me) : '';
  const bad = !!trouble;
  const b = {
    me: sq(s.pos[mine]), opp: sq(s.pos[them]),
    walls: s.walls.map((w) => ({ ...wl(w), who: w.by === mine ? 'me' : 'opp' })),
    targets: myTurn && mode === 'move' && !lost ? steps(s, R.me).map(sq) : [],
    preview: myTurn && mode === 'wall' && preview ? { ...wl(preview), bad } : null,
  };
  // The winner's own moves: the first player made the odd ones.
  const winnerMoves = s.winner === s.order[0] ? Math.ceil(s.moves / 2) : Math.floor(s.moves / 2);
  const end = s.winner !== null ? { won: s.winner === mine, label: s.winner === mine ? `${winnerMoves}수` : `${label(s.winner)} 도착` } : null;
  const sc = {
    me: { name: label(mine), walls: s.left[mine], active: s.turn === mine && !end, away: s.away[mine] },
    opp: { name: label(them), walls: s.left[them], active: s.turn === them && !end, away: s.away[them] },
    clock: end || connecting ? null : {
      text: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`,
      label: s.turn === R.me ? '내 차례' : `${label(s.turn)} 차례`, who: s.turn === mine ? 'me' : 'opp', low,
    },
    end, t: Math.round((left / total) * 100), myTurn: myTurn && t - myTurnAt < MY_TURN,
  };
  let howto;
  let dock;
  if (connecting) {
    howto = player ? '다른 기기에서 판을 받아 오면 이어서 해요.' : '참가자에게 연결하는 중이에요.';
    dock = view.watchBox('연결하는 중이에요');
  } else if (end) {
    howto = end.won ? `${winnerMoves}수 만에 맞은편 끝줄에 닿았어요.` : `${label(s.winner)}${screens.이가(label(s.winner))} 먼저 끝줄에 닿았어요.`;
    dock = view.endButtons(practice(), R.overLeft());
  } else if (!player) {
    howto = '관전 중이에요. 이 게임이 끝나면 다음 대기실에 자동으로 들어가요.';
    dock = view.watchBox(`${n[s.turn]} 차례`);
  } else if (lost) {
    howto = '다시 연결하는 중이에요. 그동안 내 차례는 저절로 한 칸 가요.';
    dock = view.controls({ mode: 'move', active: false, wallsLeft: s.left[R.me] });
  } else if (myTurn) {
    howto = mode === 'wall'
      ? (trouble === 'overlap' ? '다른 벽과 겹치거나 엇갈려서 놓을 수 없어요.'
        : trouble ? `${trouble === R.me ? '내' : `${label(trouble)}의`} 길이 완전히 막혀요. 어딘가는 나갈 길을 남겨야 해요.` : preview ? '화살표로 한 칸씩 옮기고 [여기 놓기]를 눌러요.' : '판을 누르면 그 근처로 벽이 와요.')
      : low ? '곧 말이 가장 짧은 길로 저절로 한 칸 가요.' : s.away[R.me] ? '자리를 비운 동안 말이 저절로 갔어요. 직접 두면 풀려요.' : '보라 점을 누르면 말이 가요.';
    dock = view.controls({ mode, active: true, wallsLeft: s.left[R.me], preview: preview && wl(preview), canPlace: preview && !bad });
  } else {
    const who = label(s.turn);
    howto = s.away[s.turn] ? `${who} 자리 비움: 10초 뒤 말이 저절로 한 칸 가요.`
      : practice() ? `${who}${screens.이가(who)} 생각하는 중이에요.` : `${who}의 차례예요. 1분이 지나면 말이 저절로 한 칸 가요.`;
    dock = view.controls({ mode: 'move', active: false, wallsLeft: s.left[R.me] });
  }
  return view.game({ score: sc, board: b, goalTop: player ? '내 도착줄' : `${n[mine]} 도착줄`, goalBottom: `${label(them)} 도착줄`,
    howto, bad: !!bad, dock });
}

const drawn = ['', ''];
function render() {
  screens.setTitle(practice() ? `혼자하기${level ? ` · ${LEVELS.find((x) => x.id === level).name}` : ''}` : ROOMS.find((x) => x.id === R.room)?.name ?? '길막기');
  const cur = R.cur;
  let main;
  if (!R.room) {
    main = R.offline ? screens.roomList(null, '인터넷에 연결되지 않아 방에는 들어갈 수 없어요. 연결되면 자동으로 이어져요.')
      : !R.rooms ? screens.roomList(null, '방 목록을 불러오는 중…') : screens.roomList(R.roomList());
  } else if (practice()) main = R.game ? gameScreen() : screens.levels(LEVELS);
  else if (R.offline) main = screens.message('온라인에서만 할 수 있어요', '인터넷에 연결되지 않았어요. 인터넷이 연결되면 자동으로 이어져요.');
  else if (R.newer) main = screens.message('새로고침해 주세요', '다른 사람의 게임이 더 새 버전이라 연결할 수 없어요.', '<button class="primary" data-act="reload">새로고침</button>');
  else if (!R.me || !cur) main = screens.message('', '확인하는 중…');
  else if (cur.status === 'lobby') {
    const { members, ready, full, wait, canStart } = R.lobby();
    const caption = ready.length < 2 ? '두 사람이 모이면 시작할 수 있어요. 이 화면을 연 사람은 자동으로 들어와요.'
      : full ? '자리가 다 찼어요. 시작하면 관전할 수 있어요.'
        : wait > 0 ? `다른 사람이 들어올 수 있게 <span class="num">${wait}</span>초 뒤에 켜져요.`
          : '누구든 시작을 누르면 시작해요. 누가 먼저 둘지는 추첨해요.';
    main = screens.lobby({ members, canStart, caption, seats: 2 });
  } else if (R.gid === cur.gameId && R.game) main = gameScreen();
  else if (R.choice === 'wait') main = screens.waiting(cur.order.map((o) => o.name));
  else main = screens.busy(cur.order.map((o) => o.name));
  const s = R.game?.state;
  const atTable = R.atTable();
  document.body.classList.toggle('my-turn', !!(atTable && s && R.synced && s.winner === null && s.turn === R.me));
  const top = rulesOpen ? view.rules() : '';
  if (main !== drawn[0]) { screens.draw($app, main); drawn[0] = main; }
  if (top !== drawn[1]) { screens.draw($sheet, top); drawn[1] = top; }
}

// ---------- taps ----------
function boardTap(e) {
  const svg = e.target.closest('svg.board');
  const s = R.game?.state;
  if (!svg || !s || s.turn !== R.me || !R.synced || s.winner !== null) return;
  const box = svg.getBoundingClientRect();
  const x = ((e.clientX - box.left) / box.width) * view.SIZE;
  const y = ((e.clientY - box.top) / box.height) * view.SIZE;
  if (mode === 'move') {
    // The square I may move to nearest the tap (so a slightly missed tap still counts).
    let best = null;
    let bestD = Infinity;
    for (const to of steps(s, R.me)) {
      const [cx, cy] = view.centre(sq(to));
      const d = Math.hypot(cx - x, cy - y);
      if (d < bestD) { best = to; bestD = d; }
    }
    if (best && bestD < 40) R.send({ kind: 'play', uid: R.me, to: best });
  } else {
    const [vr, vc] = view.crossingAt(x, y);
    const o = preview?.o ?? 'h';
    preview = wl({ r: vr, c: vc, o }); // wl turns view squares back too
    previewAt = now();
  }
}

document.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  const pick = e.target.closest('[data-room]')?.dataset.room;
  const s = R.game?.state;
  if (pick) { navigated = true; location.hash = pick; }
  else if (act === 'back') {
    if (!R.room) location.href = '../';
    else if (navigated) history.back();
    else location.replace('#');
  }
  else if (act === 'rules') rulesOpen = true;
  else if (act === 'close' && e.target.dataset.act === 'close') rulesOpen = false;
  else if (act === 'reload') location.reload();
  else if (act === 'practice') { navigated = true; location.hash = PRACTICE; }
  else if (act === 'level') { level = e.target.closest('[data-level]').dataset.level; startPractice(); }
  else if (act === 'again') startPractice();
  else if (act === 'watch') R.watch();
  else if (act === 'wait') R.wait();
  else if (act === 'start') R.start();
  else if (act === 'move') { mode = 'move'; preview = null; }
  else if (act === 'wall') { mode = 'wall'; preview = null; }
  else if (act === 'cancel') { mode = 'move'; preview = null; }
  else if (act === 'turn' && preview) preview = { ...preview, o: preview.o === 'h' ? 'v' : 'h' };
  else if (act === 'nudge' && preview) {
    // Arrows move the wall as I see it; on a turned board that is the other way round.
    const [dr, dc] = { u: [-1, 0], d: [1, 0], l: [0, -1], r: [0, 1] }[e.target.closest('[data-dir]').dataset.dir];
    const k = flipped() ? -1 : 1;
    preview = { ...preview, r: Math.min(7, Math.max(0, preview.r + dr * k)), c: Math.min(7, Math.max(0, preview.c + dc * k)) };
  } else if (act === 'place' && preview && s?.turn === R.me && now() - previewAt > GUARD && wallFits(s, preview, R.me)) {
    R.send({ kind: 'play', uid: R.me, wall: preview });
  } else boardTap(e);
  render();
});

function startPractice() {
  if (level) R.practice([{ uid: R.me || 'me', name }, CPU]);
}

async function main() {
  render();
  await R.open();
  addEventListener('hashchange', () => { rulesOpen = false; level = null; R.route(startPractice); });
  R.route(startPractice);
  setInterval(tick, 250);
}
main();
