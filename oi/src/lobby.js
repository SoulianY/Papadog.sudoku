// The little that goes through Firestore: the one table (papadog_oi/current), who is in a room
// (rooms/{gameId}/peers), and the WebRTC offers and answers (rooms/{gameId}/signals/{from}_{to}).
// The game itself travels between devices (mesh.js), never through here.
import { connect } from '../../friends/src/cloud.js';
import { VER } from './engine.js';

let s = null; // { fs, db, uid }
export async function open() {
  s = await connect();
  return s.uid;
}

const table = () => s.fs.doc(s.db, 'papadog_oi', 'current');
const room = (gid, ...path) => s.fs.doc(s.db, 'papadog_oi_rooms', gid, ...path);
const roomList = (gid, name) => s.fs.collection(s.db, 'papadog_oi_rooms', gid, name);
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const data = (snap) => (snap.exists() ? snap.data({ serverTimestamps: 'estimate' }) : null);

export const watchTable = (cb) => s.fs.onSnapshot(table(), (snap) => cb(data(snap)), () => cb(undefined));

// A fresh lobby, unless someone already replaced the game `was` (null: there is no table yet).
export function openLobby(was) {
  return s.fs.runTransaction(s.db, async (tx) => {
    const cur = data(await tx.get(table()));
    if ((cur?.gameId ?? null) !== was) return;
    const now = s.fs.serverTimestamp();
    tx.set(table(), { gameId: newId(), status: 'lobby', at: now, seed: 0, order: [], aliveAt: now });
  });
}

// Start with these players ([{ uid, name }], in seat order) if the lobby is still open.
export function startGame(gid, order) {
  return s.fs.runTransaction(s.db, async (tx) => {
    const cur = data(await tx.get(table()));
    if (cur?.gameId !== gid || cur.status !== 'lobby') return;
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] | 0;
    tx.update(table(), { status: 'playing', seed, order, aliveAt: s.fs.serverTimestamp() });
  });
}

export function touchAlive(gid) {
  return s.fs.runTransaction(s.db, async (tx) => {
    const cur = data(await tx.get(table()));
    if (cur?.gameId === gid) tx.update(table(), { aliveAt: s.fs.serverTimestamp() });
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
