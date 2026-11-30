// This device's friend data in localStorage, so the page works offline with the last records fetched.
// { name, code, friends: [uid], players: { uid: { name, code, stats } }, syncedAt, publishedStats,
//   linked: [uid] friends already told I added them, removed: [uid] unfriended, notes still to delete online }
const KEY = 'friends';

export function load() {
  try {
    return { friends: [], players: {}, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { friends: [], players: {} };
  }
}

export function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {}
}
