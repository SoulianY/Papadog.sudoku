// Firestore rule checks for the friend records. Needs the emulator: `npm run test:rules`.
import { test, before, after } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, collection, getDocs, serverTimestamp } from 'firebase/firestore';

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

test('adding a friend leaves a note only the added person can list, and only as yourself', async () => {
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
  const carol = env.authenticatedContext('carol').firestore();
  await assertFails(deleteDoc(doc(carol, 'papadog_players/bob/followers/alice')));
  await assertSucceeds(deleteDoc(doc(bob, 'papadog_players/bob/followers/alice')));
  await assertSucceeds(setDoc(doc(alice, 'papadog_players/bob/followers/alice'), { at: serverTimestamp() }));
  await assertSucceeds(deleteDoc(doc(alice, 'papadog_players/bob/followers/alice')));
});
