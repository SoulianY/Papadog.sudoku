// This device's friend data in localStorage, so the page works offline with the last records fetched.
// { name, code, friends: [uid], players: { uid: { name, code, stats } }, syncedAt, publishedStats,
//   linked: [uid] friends already told I added them, adminUid }
// A player who never picked a name gets a random one, so the code can be claimed without asking.
const KEY = 'friends';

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
