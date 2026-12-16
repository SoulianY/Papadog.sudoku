// The online part shared by the games played together (오이 다섯 개, 길막기): six rooms; in a room
// everyone lands on its one table — the lobby if it is open, otherwise a choice to watch the game in
// progress or wait for the next. Players and watchers link up directly (mesh.js) and pass moves
// around; every device works the game out from the same moves (chain.js), so there is no host and
// anyone may leave. A room nobody has marked "people are here" for 10 s is empty, and the next person
// to come in starts it afresh. Also the local game against computers (practice), which uses none of
// the network. The game keeps its rules, its clocks and its screens.
import * as lobby from './lobby.js';
import { Mesh } from './mesh.js';
import { configured } from '../friends/src/cloud.js';

const OVER = 10000; // the winner stays up this long, then a new lobby opens
const BEAT = 5000; // someone in a room marks "people are here" this often
const EMPTY = 10000; // a room nobody marked for this long is empty
const PROBE = 8000; // inside an unmarked room with no link for this long: everyone else is gone
const HEARD = 12000; // a device not heard from for this long is shown as gone
const LOCK = 5000; // a new lobby cannot start for this long, so people can come in
const RETRY = 15000; // an offer that has not opened a link in this long is made again
export const PRACTICE = 'practice';
export const ROOMS = lobby.ROOMS;

const now = () => Date.now();
export const ms = (t) => (t?.toMillis ? t.toMillis() : 0);

// key: the game's Firestore name ('oi'); ver: its version (devices on other versions do not link);
// name: my name; seats: most players in a game; resolve(cur, moves): the game from the moves;
// isOver(state); onTip(before): a new move changed the game; onChange(): something to redraw.
export function createRoom({ key, ver, name, seats, resolve, isOver, onTip, onChange }) {
  const r = {
    me: null, room: null, rooms: undefined, cur: undefined, offline: false, newer: false,
    gid: null, game: null, synced: false, tipAt: 0, linkedAt: now(), choice: null, satIn: null, peers: [],
    overAt: 0,
  };
  let roomsUnsub = null;
  let tableUnsub = null;
  let enteredAt = 0;
  let mesh = null;
  let unsubs = [];
  let called = new Map(); // uid → when I last offered a link
  const moves = new Map();
  const heard = new Map(); // uid → last message time
  let hellos = 0;
  let helloAt = 0;
  const once = new Set(); // table writes already tried (by key)
  const tryOnce = (k, fn) => { if (!once.has(k)) { once.add(k); fn().catch(() => once.delete(k)); } };

  r.order = () => (r.cur?.order ?? []).map((o) => o.uid);
  r.names = () => Object.fromEntries((r.cur?.order ?? []).map((o) => [o.uid, o.name]));
  r.playing = () => r.cur?.status === 'playing';
  r.isPlayer = (u) => r.playing() && r.order().includes(u);
  r.heardOf = (u) => u === r.me || r.room === PRACTICE || now() - (heard.get(u) ?? 0) < HEARD;
  r.linked = () => (r.room === PRACTICE ? 1 : mesh?.linked().length ?? 0);
  // At the game's table (playing, or watching with links), as opposed to lobby or notices.
  r.atTable = () => r.room === PRACTICE || (!!r.room && r.gid === r.cur?.gameId && r.playing() && !!r.game);

  // ---------- links ----------
  // Who offers: a watcher to a player; between two players (or in the lobby) the larger uid.
  const shouldCall = (u) => (r.playing() ? (r.isPlayer(r.me) ? r.isPlayer(u) && r.me > u : r.isPlayer(u)) : r.me > u);
  function call(u) {
    called.set(u, now());
    mesh.call(u).catch(() => {});
  }
  function callOnce(u) {
    if (u === r.me || called.has(u) || mesh.linked().includes(u) || !shouldCall(u)) return;
    call(u);
  }
  // Still someone to link with: a player of the game, or someone who came into this lobby.
  const wanted = (u) => (r.playing() ? r.order().includes(u) : r.peers.some((p) => p.uid === u));

  function enterRoom(g) {
    leaveRoom();
    r.gid = g;
    enteredAt = now();
    mesh = new Mesh({
      signal: { offer: (to, sdp) => lobby.offer(g, to, sdp), answer: (from, sdp, n) => lobby.answer(g, from, sdp, n) },
      onMessage,
      onOpen(u) {
        r.linkedAt = now();
        heard.set(u, now());
        mesh.to(u, { t: 's', moves: [...moves.values()] });
        hello();
        onChange();
      },
      onDrop(u) {
        if (shouldCall(u)) call(u); // at once; tick() tries again if it does not open
        onChange();
      },
    });
    unsubs.push(lobby.watchSignals(g, (doc) => mesh?.onSignal(doc, r.me).catch(() => {})));
  }

  function leaveRoom() {
    unsubs.forEach((u) => u());
    unsubs = [];
    mesh?.close();
    mesh = null;
    r.gid = null;
    called = new Map();
    r.peers = [];
    moves.clear();
    heard.clear();
    r.game = null;
    r.synced = false;
  }

  function hello() {
    helloAt = now();
    mesh?.broadcast({ id: `h:${r.me}:${hellos++}`, t: 'h', uid: r.me, name, ver });
  }

  function onMessage(msg) {
    if (msg.t === 'h') {
      heard.set(msg.uid, now());
      if (msg.ver > ver) r.newer = true;
    } else if (msg.t === 'm') {
      heard.set(msg.m.by, now());
      addMove(msg.m, false);
    } else if (msg.t === 's') {
      r.synced = true;
      for (const m of msg.moves) addMove(m, true);
    }
    onChange();
  }

  function addMove(m, pass) {
    if (moves.has(m.id)) return;
    moves.set(m.id, m);
    if (pass) mesh?.broadcast({ id: `m:${m.id}`, t: 'm', m });
    recompute();
  }

  // A move of mine (or of a computer: by = its uid) after the latest one.
  r.send = (move) => {
    const m = { id: crypto.randomUUID(), parent: r.game.tip, by: r.me, ...move };
    moves.set(m.id, m);
    mesh?.broadcast({ id: `m:${m.id}`, t: 'm', m });
    recompute();
  };

  function recompute() {
    if (!r.playing()) return;
    const before = r.game?.tip;
    const was = r.game;
    r.game = resolve(r.cur, [...moves.values()]);
    if (r.game.tip === before) return;
    r.tipAt = now();
    onTip(was);
  }

  // ---------- the room's document ----------
  function onTable(doc) {
    if (doc === undefined) { r.offline = true; onChange(); return; }
    r.offline = false;
    const was = r.cur;
    r.cur = doc;
    if (!doc) { tryOnce(`first:${r.room}`, () => lobby.openLobby(r.room, null)); onChange(); return; }
    if (was?.gameId !== doc.gameId) {
      leaveRoom();
      r.choice = null;
      r.overAt = 0;
    }
    if (doc.status === 'lobby') {
      if (r.gid !== doc.gameId) {
        enterRoom(doc.gameId);
        r.satIn = doc.gameId;
        lobby.join(doc.gameId, name).catch(() => {});
        unsubs.push(lobby.watchPeers(doc.gameId, (list) => {
          r.peers = list;
          if (list.some((p) => p.ver > ver)) r.newer = true;
          for (const p of list) if (p.ver === ver) callOnce(p.uid);
          onChange();
        }));
      }
    } else if (r.isPlayer(r.me) || r.choice === 'watch' || r.satIn === doc.gameId) {
      if (r.gid === doc.gameId && was?.status === 'lobby') r.synced = true; // here from the first move
      if (r.gid !== doc.gameId) enterRoom(doc.gameId);
      for (const u of r.order()) callOnce(u);
      recompute();
    } else if (r.gid) {
      leaveRoom();
    }
    onChange();
  }

  r.watch = () => { r.choice = 'watch'; onTable(r.cur); };
  r.wait = () => { r.choice = 'wait'; onTable(r.cur); };

  // Lobby members in arrival order: [{ uid, name, me, pending }], and who can start now.
  r.lobby = () => {
    const t = now();
    const list = r.peers.filter((p) => p.ver === ver && (p.uid === r.me || r.heardOf(p.uid) || t - ms(p.at) < EMPTY))
      .sort((a, b) => ms(a.at) - ms(b.at) || (a.uid < b.uid ? -1 : 1));
    if (!list.some((p) => p.uid === r.me)) list.push({ uid: r.me, name });
    const members = list.map((p) => ({ uid: p.uid, name: p.name, me: p.uid === r.me, pending: !r.heardOf(p.uid) }));
    const ready = members.filter((m) => !m.pending);
    const full = members.findIndex((m) => m.me) >= seats;
    const wait = Math.ceil((ms(r.cur.at) + LOCK - t) / 1000);
    return { members, ready, full, wait, canStart: ready.length >= 2 && !full && wait <= 0 };
  };
  r.start = () => {
    const players = r.lobby().ready.slice(0, seats).map(({ uid, name: nm }) => ({ uid, name: nm }));
    lobby.startGame(r.room, r.cur.gameId, players).catch(() => {});
  };

  // The room list: [{ id, name, empty, count, status }].
  r.roomList = () => ROOMS.map(({ id, name: rn }) => {
    const d = r.rooms?.[id];
    const empty = !d || now() - ms(d.aliveAt) > EMPTY || !d.count;
    return { id, name: rn, empty, count: d?.count ?? 0, status: d?.status };
  });

  // ---------- practice: a game on this device only ----------
  r.practice = (order, seed = crypto.getRandomValues(new Uint32Array(1))[0] | 0) => {
    leaveRoom();
    r.me ||= 'me'; // works without signing in
    r.cur = { gameId: `practice-${now()}`, status: 'playing', seed, order };
    r.synced = true;
    recompute();
  };

  // ---------- where I am: the address (#sprout, #practice) ----------
  r.route = (startPractice) => {
    const id = location.hash.slice(1);
    const next = id === PRACTICE || ROOMS.some((x) => x.id === id) ? id : null;
    if (next === r.room && (r.room || roomsUnsub)) return;
    tableUnsub?.();
    roomsUnsub?.();
    tableUnsub = roomsUnsub = null;
    leaveRoom();
    r.cur = undefined;
    r.choice = r.satIn = null;
    r.room = next;
    if (r.room === PRACTICE) startPractice();
    else if (r.offline) { /* the screen says so */ }
    else if (r.room) tableUnsub = lobby.watchTable(r.room, onTable);
    else {
      roomsUnsub = lobby.watchRooms((d) => {
        r.offline = d === undefined;
        if (d) r.rooms = d;
        onChange();
      });
    }
    onChange();
  };

  r.open = async () => {
    if (!configured()) { r.offline = true; return; }
    try {
      r.me = await lobby.open(key, ver);
    } catch {
      r.offline = true;
      addEventListener('online', () => location.reload(), { once: true });
    }
  };

  // ---------- every quarter second ----------
  r.tick = () => {
    const t = now();
    if (mesh && t - helloAt > 5000) hello();
    if (mesh?.linked().length) r.linkedAt = t;
    // A link that never opened (or was lost and did not come back): offer it again.
    if (mesh) {
      const linked = mesh.linked();
      for (const [u, at] of called) if (t - at > RETRY && !linked.includes(u) && shouldCall(u) && wanted(u)) call(u);
    }
    const cur = r.cur;
    if (r.room && r.room !== PRACTICE && cur) {
      const g = cur.gameId;
      const since = t - ms(cur.aliveAt);
      if (mesh && r.gid === g) {
        // "People are here", with how many: the device with the smallest uid among those present, or
        // the next ones a little later if it has gone quiet.
        const present = [r.me, ...[...heard.keys()].filter((u) => u !== r.me && r.heardOf(u))].sort();
        const rank = present.indexOf(r.me);
        if (since > BEAT + rank * 1500 || (rank === 0 && present.length !== cur.count && since > 1500)) {
          tryOnce(`beat:${g}:${ms(cur.aliveAt)}:${present.length}`, () => lobby.beat(r.room, g, present.length));
        }
      }
      // Nobody marked the room for 10 s and nobody answers: start it afresh.
      if (since > EMPTY && !mesh?.linked().length && (r.gid !== g || t - enteredAt > PROBE)) {
        tryOnce(`empty:${g}`, () => lobby.openLobby(r.room, g));
      }
      // The winner has been up long enough: a new lobby.
      if (r.playing() && r.game && isOver(r.game.state)) {
        r.overAt ||= t;
        if (t - r.overAt > OVER) tryOnce(`over:${g}`, () => lobby.openLobby(r.room, g));
      }
    }
  };
  r.overLeft = () => Math.max(0, Math.ceil(((r.overAt || now()) + OVER - now()) / 1000));

  return r;
}
