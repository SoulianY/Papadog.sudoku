// The little that goes through Firestore, for one online game (`key`, e.g. 'oi'): one document per
// room (papadog_{key}/{room}: its game, and a heartbeat with how many people are in it), who came
// into a game's lobby (papadog_{key}_rooms/{gameId}/peers), and the WebRTC offers and answers
// (…/signals/{from}_{to}). The game itself travels between devices (mesh.js), never through here.
import { connect } from '../friends/src/cloud.js';

let s = null; // { fs, db, uid }
let KEY = '';
let VER = 0;
// Signs in for the game `key` whose devices speak version `ver`.
export async function open(key, ver) {
  KEY = key;
  VER = ver;
  s = await connect();
  return s.uid;
}

export const ROOMS = [
  { id: 'sprout', name: '새싹방' }, { id: 'pickle', name: '피클방' }, { id: 'acorn', name: '도토리방' },
  { id: 'jelly', name: '젤리방' }, { id: 'cloud', name: '구름방' }, { id: 'mochi', name: '찹쌀떡방' },
];

const table = (room) => s.fs.doc(s.db, `papadog_${KEY}`, room);
const room = (gid, ...path) => s.fs.doc(s.db, `papadog_${KEY}_rooms`, gid, ...path);
const roomList = (gid, name) => s.fs.collection(s.db, `papadog_${KEY}_rooms`, gid, name);
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const data = (snap) => (snap.exists() ? snap.data({ serverTimestamps: 'estimate' }) : null);

export const watchTable = (room, cb) => s.fs.onSnapshot(table(room), (snap) => cb(data(snap)), () => cb(undefined));
// All rooms: { id → document }.
export const watchRooms = (cb) => s.fs.onSnapshot(s.fs.collection(s.db, `papadog_${KEY}`),
  (snap) => cb(Object.fromEntries(snap.docs.map((d) => [d.id, d.data({ serverTimestamps: 'estimate' })]))), () => cb(undefined));

// An empty room with a fresh lobby, unless someone already replaced the game `was` (null: the room
// has no document yet).
export function openLobby(room, was) {
  return s.fs.runTransaction(s.db, async (tx) => {
    const cur = data(await tx.get(table(room)));
    if ((cur?.gameId ?? null) !== was) return;
    const now = s.fs.serverTimestamp();
    tx.set(table(room), { gameId: newId(), status: 'lobby', at: now, seed: 0, order: [], aliveAt: now, count: 0 });
  });
}

// Start with these players ([{ uid, name }], in seat order) if the lobby is still open.
export function startGame(room, gid, order) {
  return s.fs.runTransaction(s.db, async (tx) => {
    const cur = data(await tx.get(table(room)));
    if (cur?.gameId !== gid || cur.status !== 'lobby') return;
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] | 0;
    tx.update(table(room), { status: 'playing', seed, order, aliveAt: s.fs.serverTimestamp() });
  });
}

// "People are here": the heartbeat that keeps a room from counting as empty, with how many.
export function beat(room, gid, count) {
  return s.fs.runTransaction(s.db, async (tx) => {
    const cur = data(await tx.get(table(room)));
    if (cur?.gameId === gid) tx.update(table(room), { aliveAt: s.fs.serverTimestamp(), count });
  });
}

export const join = (gid, name) => s.fs.setDoc(room(gid, 'peers', s.uid), { name, ver: VER, at: s.fs.serverTimestamp() });
export const watchPeers = (gid, cb) => s.fs.onSnapshot(roomList(gid, 'peers'), (snap) =>
  cb(snap.docs.map((d) => ({ uid: d.id, ...d.data({ serverTimestamps: 'estimate' }) }))));

// Offer: the next attempt number for this pair (1 the first time); answer: only to that attempt.
export function offer(gid, to, sdp) {
  const ref = room(gid, 'signals', `${s.uid}_${to}`);
  return s.fs.runTransaction(s.db, async (tx) => {
    const n = (data(await tx.get(ref))?.n ?? 0) + 1;
    tx.set(ref, { from: s.uid, to, n, offer: sdp, answer: null, an: null });
    return n;
  });
}
export const answer = (gid, from, sdp, n) => s.fs.updateDoc(room(gid, 'signals', `${from}_${s.uid}`), { answer: sdp, an: n });

// Signals to me (offers to answer) and from me (answers to my offers).
export function watchSignals(gid, cb) {
  const q = (field) => s.fs.query(roomList(gid, 'signals'), s.fs.where(field, '==', s.uid));
  const each = (snap) => snap.docChanges().forEach((c) => c.type !== 'removed' && cb(c.doc.data()));
  const a = s.fs.onSnapshot(q('to'), each);
  const b = s.fs.onSnapshot(q('from'), each);
  return () => { a(); b(); };
}
