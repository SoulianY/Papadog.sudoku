// Online part: Firebase anonymous sign-in and the two Firestore collections the rules allow
// (papadog_codes/{code} → owner, papadog_players/{uid} → name, code, stats). The SDK is loaded only
// when needed, so the page still opens offline. Every call gives up after TIMEOUT.
import { firebaseConfig, emulator } from '../firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/12.19.0';
const TIMEOUT = 8000;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no O/0, I/1 look-alikes
export const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;

export const configured = () => Boolean(firebaseConfig);

const limit = (promise) => Promise.race([
  promise,
  new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), TIMEOUT)),
]);

let session = null;

async function connect() {
  if (session) return session;
  const [app, auth, fs] = await limit(Promise.all([
    import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`), import(`${SDK}/firebase-firestore.js`),
  ]));
  const instance = app.initializeApp(firebaseConfig, 'papadog');
  const a = auth.getAuth(instance);
  const db = fs.getFirestore(instance);
  if (emulator) {
    auth.connectAuthEmulator(a, emulator.auth, { disableWarnings: true });
    fs.connectFirestoreEmulator(db, ...emulator.firestore);
  }
  await limit(a.authStateReady());
  if (!a.currentUser) await limit(auth.signInAnonymously(a));
  session = { fs, db, uid: a.currentUser.uid };
  return session;
}

const randomCode = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), (n) => CODE_CHARS[n % CODE_CHARS.length]).join('');

// My code: the one already on the server, or a new one claimed together with my record.
// The rules refuse a code someone already has, so a clash just means trying another.
export async function register(name, stats) {
  const { fs, db, uid } = await connect();
  const mine = await limit(fs.getDoc(fs.doc(db, 'papadog_players', uid)));
  if (mine.exists()) return { uid, code: mine.data().code };
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode();
    const batch = fs.writeBatch(db);
    batch.set(fs.doc(db, 'papadog_codes', code), { uid });
    batch.set(fs.doc(db, 'papadog_players', uid), { code, name, stats, updatedAt: fs.serverTimestamp() });
    try {
      await limit(batch.commit());
      return { uid, code };
    } catch (e) {
      if (e.code !== 'permission-denied') throw e;
    }
  }
  throw new Error('no free code');
}

export async function publish(code, name, stats) {
  const { fs, db, uid } = await connect();
  await limit(fs.setDoc(fs.doc(db, 'papadog_players', uid), { code, name, stats, updatedAt: fs.serverTimestamp() }));
}

// The player who owns a friend code: { uid, name, code, stats }, or null if nobody does.
export async function findByCode(code) {
  const { fs, db } = await connect();
  const owner = await limit(fs.getDoc(fs.doc(db, 'papadog_codes', code)));
  if (!owner.exists()) return null;
  const [player] = await fetchPlayers([owner.data().uid]);
  return player ?? null;
}

// Current records of these players; ones that no longer exist are left out.
export async function fetchPlayers(uids) {
  const { fs, db } = await connect();
  const docs = await limit(Promise.all(uids.map((uid) => fs.getDoc(fs.doc(db, 'papadog_players', uid)))));
  return docs.filter((d) => d.exists()).map((d) => {
    const { name, code, stats } = d.data();
    return { uid: d.id, name, code, stats };
  });
}

// "I added this player as a friend": a note under their record, so they add me back on their next sync.
export async function follow(uid) {
  const s = await connect();
  await limit(s.fs.setDoc(s.fs.doc(s.db, 'papadog_players', uid, 'followers', s.uid), { at: s.fs.serverTimestamp() }));
}

// Players who added me.
export async function followers() {
  const s = await connect();
  const snap = await limit(s.fs.getDocs(s.fs.collection(s.db, 'papadog_players', s.uid, 'followers')));
  return snap.docs.map((d) => d.id);
}

// Unfriend both ways: drop their note on my record and mine on theirs, so neither comes back on a sync.
export async function unlink(uid) {
  const s = await connect();
  await limit(Promise.all([
    s.fs.deleteDoc(s.fs.doc(s.db, 'papadog_players', s.uid, 'followers', uid)),
    s.fs.deleteDoc(s.fs.doc(s.db, 'papadog_players', uid, 'followers', s.uid)),
  ]));
}
