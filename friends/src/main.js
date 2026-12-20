import { GAMES, ranking } from './records.js';
import { localStats } from './local.js';
import { load, save, updatePlayers, isAdmin } from './store.js';
import * as cloud from './cloud.js';
import { exchange } from './friendship.js';
import { pager, PAGE } from './pager.js';

const $ = (sel) => document.querySelector(sel);
const data = load();
let syncing = false;
const showFriends = pager($('.friends'), $('.friends + .pager'));
const showBoard = pager($('.board'), $('.board + .pager'));

const when = (t) => new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const status = (text) => { $('.status').textContent = text; };
const say = (text) => { $('.add-msg').textContent = text; };

function show(id) {
  for (const el of document.querySelectorAll('main')) el.hidden = el.id !== id;
}

async function everyone() {
  const mine = { uid: 'me', isMe: true, name: data.name, code: data.code, stats: await localStats() };
  return [mine, ...data.friends.map((uid) => data.players[uid]).filter(Boolean)];
}

const valueText = (game, value) => `${value.toLocaleString()}${game.unit}`;

async function render() {
  $('.my-name').textContent = data.name;
  $('.code').textContent = data.code ?? '······';
  $('.copy').disabled = !data.code;
  const all = await everyone();
  $('.games').replaceChildren(...GAMES.filter((g) => !g.owner || isAdmin()).map((game) => {
    const rows = ranking(all, game.id);
    const mine = rows.find((r) => r.isMe);
    const top = rows[0];
    const li = document.createElement('li');
    li.innerHTML = `
      <span class="g-name"></span>
      <span class="g-me"><b>${mine.rank}위</b> / ${rows.length}명</span>
      <span class="g-top"></span>
      <button class="more" data-game="${game.id}">자세히</button>`;
    li.querySelector('.g-name').textContent = game.name;
    li.querySelector('.g-top').textContent = top.value === 0
      ? '아직 아무도 기록이 없어요'
      : rows.length > 1 ? `1등 ${top.isMe ? '나' : top.name} ${valueText(game, top.value)}` : `내 기록 ${valueText(game, mine.value)}`;
    li.classList.toggle('lead', mine.rank === 1 && mine.value > 0 && rows.length > 1);
    return li;
  }));
  $('.friend-count').textContent = `${data.friends.length}명`;
  const friendItem = (uid) => {
    const p = data.players[uid] ?? { name: '(불러오지 못함)', code: '' };
    const li = document.createElement('li');
    li.innerHTML = '<button class="f-open"><span class="f-name"></span><span class="f-code"></span></button>';
    const btn = li.querySelector('.f-open');
    btn.dataset.uid = uid;
    btn.disabled = !data.players[uid];
    li.querySelector('.f-name').textContent = p.name;
    li.querySelector('.f-code').textContent = p.code;
    return li;
  };
  if (data.friends.length) showFriends(data.friends, friendItem);
  else showFriends([{}], () => Object.assign(document.createElement('li'), { className: 'empty', textContent: '친구 코드를 추가하면 게임별 순위를 비교할 수 있어요.' }));
}

function showOffline(reason) {
  status(`${reason} ${data.syncedAt ? `${when(data.syncedAt)}에 받은 기록이에요.` : '아직 받은 친구 기록이 없어요.'}`);
}

// Online: claim or keep my code, upload my stats, add the admin, fetch every friend's current records.
// Offline or on any failure: keep showing what was fetched last time.
async function sync() {
  if (!cloud.configured()) return status('온라인 기능을 준비하고 있어요. 지금은 내 기록만 보여요.');
  if (syncing) return;
  if (!navigator.onLine) return showOffline('오프라인이에요.');
  syncing = true;
  status('기록을 주고받는 중이에요…');
  try {
    const added = await exchange(data);
    const uids = [...data.friends];
    updatePlayers(data, uids, await cloud.fetchPlayers(uids));
    data.syncedAt = Date.now();
    save(data);
    const names = added.map((uid) => data.players[uid]?.name).filter(Boolean);
    status(names.length ? `${names.join(', ')}님이 나를 친구로 추가해서 내 친구 목록에도 넣었어요.` : '방금 갱신했어요.');
  } catch {
    showOffline('서버에 연결하지 못했어요.');
  }
  syncing = false;
  render();
}

// ---------- name ----------

const dialog = $('.name-dialog');
function askName() {
  $('.name-input').value = data.name;
  dialog.showModal();
}
$('.name-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('.name-input').value.trim();
  if (!name) return;
  data.name = name.slice(0, 12);
  data.publishedStats = null; // upload again with the new name
  save(data);
  dialog.close();
  render();
  sync();
});
$('.rename').addEventListener('click', askName);

// ---------- code and friends ----------

$('.copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(data.code);
    $('.copy').textContent = '복사됨';
  } catch {
    $('.copy').textContent = data.code;
  }
  setTimeout(() => { $('.copy').textContent = '복사'; }, 1500);
});

$('.add').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = $('.add-code');
  const code = input.value.trim().toUpperCase();
  if (!cloud.CODE_PATTERN.test(code)) return say('친구 코드는 영문·숫자 6자리예요.');
  if (code === data.code) return say('내 코드예요. 친구의 코드를 넣어 주세요.');
  if (!cloud.configured() || !navigator.onLine) return say('친구 추가는 온라인일 때 할 수 있어요.');
  if (!data.code) return say('내 코드를 받는 중이에요. 잠시 뒤 다시 해 주세요.');
  say('찾는 중이에요…');
  try {
    const friend = await cloud.findByCode(code);
    if (!friend) return say('그 코드를 쓰는 사람이 없어요. 코드를 다시 확인해 주세요.');
    if (data.friends.includes(friend.uid)) return say(`${friend.name}님은 이미 친구예요.`);
    await cloud.follow(friend.uid);
    data.friends.push(friend.uid);
    data.linked = [...(data.linked ?? []), friend.uid];
    data.players[friend.uid] = friend;
    save(data);
    input.value = '';
    say(`${friend.name}님을 친구로 추가했어요. ${friend.name}님 목록에도 내가 추가돼요.`);
    render();
  } catch {
    say('서버에 연결하지 못했어요. 잠시 뒤 다시 해 주세요.');
  }
});

// ---------- screens: #rank/<game> one game's full ranking, #friend/<uid> one friend against me ----------
// Each screen is a history entry, so the phone's back gesture steps back through them.

let navigated = false; // whether this visit has pushed a screen (else ‹ must not leave the page)
let listY = 0, boardGame = null;
history.scrollRestoration = 'manual';
const go = (hash) => { navigated = true; location.hash = hash; };

async function openRank(game) {
  $('.detail-title').textContent = game.name;
  const rows = ranking(await everyone(), game.id);
  // Coming back from a friend keeps the page; a new game opens on my page.
  const start = boardGame === game.id ? undefined : Math.floor(rows.findIndex((r) => r.isMe) / PAGE);
  boardGame = game.id;
  showBoard(rows, (r) => {
    const li = document.createElement('li');
    li.classList.toggle('me', Boolean(r.isMe));
    li.classList.toggle('first', r.rank === 1);
    if (!r.isMe) li.dataset.uid = r.uid;
    li.innerHTML = `<span class="r-rank">${r.rank}</span><span class="r-name"></span><span class="r-value">${valueText(game, r.value)}</span>`;
    li.querySelector('.r-name').textContent = r.isMe ? `${r.name} (나)` : r.name;
    return li;
  }, start);
  show('detail');
}

// Per game: the friend's and my rank among everyone (me and all my friends) and number; the one ahead is marked.
async function openFriend(uid) {
  const friend = data.players[uid];
  const all = await everyone();
  $('.friend-title').textContent = friend.name;
  $('.friend-sub').textContent = friend.code;
  $('.vs-them').textContent = friend.name;
  $('.versus').replaceChildren(...GAMES.filter((g) => !g.owner || isAdmin()).map((game) => {
    const rows = ranking(all, game.id);
    const them = rows.find((r) => r.uid === uid);
    const me = rows.find((r) => r.isMe);
    const li = document.createElement('li');
    li.innerHTML = '<span class="vs-game"></span><span class="vs-cell"><b></b><small></small></span><span class="vs-cell"><b></b><small></small></span>';
    li.querySelector('.vs-game').textContent = game.name;
    [them, me].forEach((r, i) => {
      const cell = li.querySelectorAll('.vs-cell')[i];
      cell.querySelector('b').textContent = valueText(game, r.value);
      cell.querySelector('small').textContent = `${r.rank}위 / ${rows.length}명`;
      cell.classList.toggle('ahead', r.value > (i ? them : me).value);
    });
    return li;
  }));
  show('friend');
}

async function route() {
  const [kind, id] = decodeURIComponent(location.hash.slice(1)).split('/');
  const leavingList = !$('#list').hidden;
  if (leavingList) listY = scrollY;
  const game = kind === 'rank' && GAMES.find((g) => g.id === id);
  if (game) await openRank(game);
  else if (kind === 'friend' && data.players[id]) await openFriend(id);
  else {
    show('list');
    scrollTo(0, listY);
    return;
  }
  if (leavingList || kind === 'friend') scrollTo(0, 0);
}

$('.games').addEventListener('click', (e) => {
  const btn = e.target.closest('.more');
  if (btn) go(`rank/${btn.dataset.game}`);
});
$('.friends').addEventListener('click', (e) => {
  const btn = e.target.closest('.f-open');
  if (btn) go(`friend/${btn.dataset.uid}`);
});
$('.board').addEventListener('click', (e) => {
  const li = e.target.closest('li[data-uid]');
  if (li) go(`friend/${li.dataset.uid}`);
});
for (const btn of document.querySelectorAll('.nav-back')) {
  btn.addEventListener('click', () => (navigated ? history.back() : location.replace('#')));
}
addEventListener('hashchange', route);

addEventListener('online', sync);
addEventListener('offline', () => showOffline('오프라인이에요.'));

await render();
await route();
sync();
navigator.serviceWorker?.register('../sw.js').catch(() => {});
