// This device's friend data in localStorage, so the page works offline with the last records fetched.
// { name, code, friends: [uid], players: { uid: { name, code, stats } }, syncedAt, publishedStats,
//   linked: [uid] friends already told I added them, adminUid }
// A player who never picked a name gets a random one, so the code can be claimed without asking.
const KEY = 'friends';
export const ADMIN_CODE = '6MHDSL';
// Games marked owner: true are shown only on the admin's device for now (user decision).
export const isAdmin = () => load().code === ADMIN_CODE;

const MOODS = ['졸린', '배고픈', '용감한', '느긋한', '수줍은', '씩씩한', '날쌘', '엉뚱한', '다정한', '꼼꼼한', '신난', '조용한'];
const ANIMALS = ['수달', '펭귄', '너구리', '고양이', '강아지', '다람쥐', '판다', '여우', '토끼', '고래', '부엉이', '햄스터'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const randomName = () => `${pick(MOODS)} ${pick(ANIMALS)} ${10 + Math.floor(Math.random() * 90)}`;

export function load() {
  let data;
  try {
    data = { friends: [], players: {}, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    data = { friends: [], players: {} };
  }
  if (!data.name) {
    data.name = randomName();
    save(data);
  }
  return data;
}

export function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {}
}

// Fresh records of these friends. A friend whose record is gone was deleted: they leave my list.
export function updatePlayers(data, uids, players) {
  for (const p of players) data.players[p.uid] = p;
  const gone = new Set(uids.filter((uid) => !players.some((p) => p.uid === uid)));
  if (!gone.size) return;
  data.friends = data.friends.filter((uid) => !gone.has(uid));
  data.linked = (data.linked ?? []).filter((uid) => !gone.has(uid));
  for (const uid of gone) delete data.players[uid];
}
