// Firestore rule checks for the friend records. Needs the emulator: `npm run test:rules`.
import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, collection, getDocs, query, where, serverTimestamp } from 'firebase/firestore';

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-papadog',
    firestore: { rules: readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8181 },
  });
});
after(() => env.cleanup());

const player = (code, extra = {}) => ({ code, name: '파파독', stats: { lights: 3 }, updatedAt: serverTimestamp(), ...extra });
async function join(db, uid, code) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'papadog_codes', code), { uid });
  batch.set(doc(db, 'papadog_players', uid), player(code));
  return batch.commit();
}

test('a new player takes a code and their record together', async () => {
  const db = env.authenticatedContext('alice').firestore();
  await assertSucceeds(join(db, 'alice', 'ABC234'));
});

test('a code that is taken cannot be taken again or by someone else', async () => {
  const bob = env.authenticatedContext('bob').firestore();
  await assertFails(join(bob, 'bob', 'ABC234'));
  await assertFails(setDoc(doc(bob, 'papadog_players', 'bob'), player('ABC234')));
});

test('a player cannot make a second code', async () => {
  const db = env.authenticatedContext('alice').firestore();
  await assertFails(setDoc(doc(db, 'papadog_codes', 'ZZZ999'), { uid: 'alice' }));
});

test('codes must be six letters or digits without look-alikes', async () => {
  const db = env.authenticatedContext('carol').firestore();
  await assertFails(join(db, 'carol', 'abc234'));
  await assertFails(join(db, 'carol', 'O0I1AB'));
  await assertSucceeds(join(db, 'carol', 'CAR789'));
});

test('a player updates their own name and stats, but not their code or other fields', async () => {
  const db = env.authenticatedContext('alice').firestore();
  const ref = doc(db, 'papadog_players', 'alice');
  await assertSucceeds(updateDoc(ref, { name: '앨리스', stats: { lights: 9, fit: 2 }, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(ref, { code: 'CAR789', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(ref, { admin: true, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(ref, { name: '열세글자가넘는아주긴닉네임', updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(ref, { name: '', updatedAt: serverTimestamp() }));
});

test('anyone signed in can read one record or code, nobody can list them, nobody writes for others', async () => {
  const bob = env.authenticatedContext('bob').firestore();
  await assertSucceeds(getDoc(doc(bob, 'papadog_codes', 'ABC234')));
  await assertSucceeds(getDoc(doc(bob, 'papadog_players', 'alice')));
  await assertFails(getDocs(collection(bob, 'papadog_players')));
  await assertFails(getDocs(collection(bob, 'papadog_codes')));
  await assertFails(updateDoc(doc(bob, 'papadog_players', 'alice'), { name: '해커', updatedAt: serverTimestamp() }));
  const anon = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(anon, 'papadog_players', 'alice')));
});

test('adding a friend leaves a note only the added person can list, only as yourself, and nobody deletes it', async () => {
  const bob = env.authenticatedContext('bob').firestore();
  await join(bob, 'bob', 'BBB234');
  const alice = env.authenticatedContext('alice').firestore();
  await assertSucceeds(setDoc(doc(alice, 'papadog_players/bob/followers/alice'), { at: serverTimestamp() }));
  await assertFails(setDoc(doc(alice, 'papadog_players/bob/followers/carol'), { at: serverTimestamp() })); // not as someone else
  await assertFails(setDoc(doc(alice, 'papadog_players/alice/followers/alice'), { at: serverTimestamp() })); // not yourself
  await assertFails(setDoc(doc(alice, 'papadog_players/nobody/followers/alice'), { at: serverTimestamp() })); // only existing players
  await assertFails(setDoc(doc(alice, 'papadog_players/bob/followers/alice'), { at: serverTimestamp(), extra: 1 }));
  await assertSucceeds(getDocs(collection(bob, 'papadog_players/bob/followers')));
  await assertFails(getDocs(collection(alice, 'papadog_players/bob/followers')));
  // There is no unfriending, so nobody deletes these notes.
  await assertFails(deleteDoc(doc(bob, 'papadog_players/bob/followers/alice')));
  await assertFails(deleteDoc(doc(alice, 'papadog_players/bob/followers/alice')));
});

// ---------- 오이 다섯 개 ----------
const sig = (from, to, n, extra = {}) => ({ from, to, n, offer: 'v=0 offer', answer: null, an: null, ...extra });

test('oi: six rooms, each document has a fixed shape', async () => {
  const db = env.authenticatedContext('alice').firestore();
  const ref = doc(db, 'papadog_oi', 'sprout');
  const lobby = { gameId: 'g1', status: 'lobby', at: serverTimestamp(), seed: 0, order: [], aliveAt: serverTimestamp(), count: 0 };
  await assertSucceeds(setDoc(ref, lobby));
  await assertSucceeds(updateDoc(ref, { status: 'playing', seed: 123, order: [{ uid: 'alice', name: 'a' }, { uid: 'bob', name: 'b' }] }));
  await assertSucceeds(updateDoc(ref, { aliveAt: serverTimestamp(), count: 3 }));
  await assertFails(updateDoc(ref, { count: -1 }));
  await assertFails(updateDoc(ref, { status: 'done' }));
  await assertFails(updateDoc(ref, { order: Array.from({ length: 7 }, (_, i) => ({ uid: `u${i}`, name: 'x' })) }));
  await assertFails(updateDoc(ref, { extra: 1 }));
  await assertFails(setDoc(doc(db, 'papadog_oi', 'current'), lobby)); // not one of the rooms
  await assertSucceeds(setDoc(doc(db, 'papadog_gm', 'sprout'), lobby)); // 길막기 has the same rooms
  await assertFails(setDoc(doc(db, 'someone_else', 'sprout'), lobby)); // and nothing outside the games
  await assertFails(getDoc(doc(db, 'someone_else', 'sprout')));
  await assertSucceeds(getDocs(collection(db, 'papadog_oi')));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'papadog_oi', 'sprout')));
});

test('oi: a peer writes only their own entry in a room, and anyone signed in can list the room', async () => {
  const alice = env.authenticatedContext('alice').firestore();
  await assertSucceeds(setDoc(doc(alice, 'papadog_oi_rooms', 'g1', 'peers', 'alice'), { name: '앨리스', ver: 1, at: serverTimestamp() }));
  await assertFails(setDoc(doc(alice, 'papadog_oi_rooms', 'g1', 'peers', 'bob'), { name: '밥', ver: 1, at: serverTimestamp() }));
  await assertFails(setDoc(doc(alice, 'papadog_oi_rooms', 'g1', 'peers', 'alice'), { name: '', ver: 1, at: serverTimestamp() }));
  await assertFails(setDoc(doc(alice, 'papadog_oi_rooms', 'g1', 'peers', 'alice'), { name: 'a', ver: '1', at: serverTimestamp() }));
  const bob = env.authenticatedContext('bob').firestore();
  await assertSucceeds(getDocs(collection(bob, 'papadog_oi_rooms', 'g1', 'peers')));
  await assertSucceeds(setDoc(doc(alice, 'papadog_gm_rooms', 'g2', 'peers', 'alice'), { name: '앨리스', ver: 1, at: serverTimestamp() }));
  await assertFails(setDoc(doc(alice, 'other_rooms', 'g2', 'peers', 'alice'), { name: '앨리스', ver: 1, at: serverTimestamp() }));
});

test('oi: signals — the sender offers, the receiver answers that offer, nobody else reads or writes', async () => {
  const bob = env.authenticatedContext('bob').firestore();
  const alice = env.authenticatedContext('alice').firestore();
  const carol = env.authenticatedContext('carol').firestore();
  const ref = (db) => doc(db, 'papadog_oi_rooms', 'g1', 'signals', 'bob_alice');
  await assertFails(setDoc(doc(bob, 'papadog_oi_rooms', 'g1', 'signals', 'bob_carol'), sig('bob', 'alice', 1))); // id mismatch
  await assertFails(setDoc(ref(alice), sig('bob', 'alice', 1))); // not the sender
  await assertFails(setDoc(ref(bob), sig('bob', 'alice', 2))); // must start at 1
  await assertSucceeds(getDoc(ref(bob))); // reading a missing one is fine (for the next n)
  await assertSucceeds(setDoc(ref(bob), sig('bob', 'alice', 1)));
  await assertFails(getDoc(ref(carol)));
  await assertSucceeds(getDoc(ref(alice)));
  await assertSucceeds(getDocs(query(collection(alice, 'papadog_oi_rooms', 'g1', 'signals'), where('to', '==', 'alice'))));
  await assertSucceeds(getDocs(query(collection(bob, 'papadog_oi_rooms', 'g1', 'signals'), where('from', '==', 'bob'))));
  await assertFails(getDocs(collection(carol, 'papadog_oi_rooms', 'g1', 'signals')));

  await assertFails(updateDoc(ref(alice), { answer: 'v=0 answer', an: 2 })); // wrong attempt number
  await assertFails(updateDoc(ref(alice), { offer: 'x', answer: 'v=0 answer', an: 1 })); // only answer and an
  await assertFails(updateDoc(ref(carol), { answer: 'v=0 answer', an: 1 }));
  await assertSucceeds(updateDoc(ref(alice), { answer: 'v=0 answer', an: 1 }));

  // Offering again: n goes up by one and the old answer is cleared; an answer to the old n is refused.
  await assertFails(setDoc(ref(bob), sig('bob', 'alice', 3)));
  await assertFails(setDoc(ref(bob), sig('bob', 'alice', 2, { answer: 'old' })));
  await assertSucceeds(setDoc(ref(bob), sig('bob', 'alice', 2, { an: 1 })));
  await assertFails(updateDoc(ref(alice), { answer: 'late', an: 1 }));
  await assertSucceeds(updateDoc(ref(alice), { answer: 'v=0 answer 2', an: 2 }));
});
