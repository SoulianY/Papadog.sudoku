import { GAMES, ranking } from './records.js';
import { localStats } from './local.js';
import { load, save } from './store.js';
import * as cloud from './cloud.js';
import { reconcile } from './friendship.js';

const $ = (sel) => document.querySelector(sel);
const data = load();
let syncing = false;

const when = (t) => new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const status = (text) => { $('.status').textContent = text; };
const say = (text) => { $('.add-msg').textContent = text; };

function show(id) {
  for (const el of document.querySelectorAll('main')) el.hidden = el.id !== id;
}

async function everyone() {
  const mine = { uid: 'me', isMe: true, name: data.name ?? '나', code: data.code, stats: await localStats() };
  return [mine, ...data.friends.map((uid) => data.players[uid]).filter(Boolean)];
}

const valueText = (game, value) => `${value.toLocaleString()}${game.unit}`;

async function render() {
  $('.my-name').textContent = data.name ?? '이름을 정해 주세요';
  $('.code').textContent = data.code ?? '······';
  $('.copy').disabled = !data.code;
  const all = await everyone();
  $('.games').replaceChildren(...GAMES.map((game) => {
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
  $('.friends').replaceChildren(...(data.friends.length
    ? data.friends.map((uid) => {
      const p = data.players[uid] ?? { name: '(불러오지 못함)', code: '' };
      const li = document.createElement('li');
      li.innerHTML = '<span class="f-name"></span><span class="f-code"></span><button class="remove">삭제</button>';
      li.querySelector('.f-name').textContent = p.name;
      li.querySelector('.f-code').textContent = p.code;
      li.querySelector('.remove').dataset.uid = uid;
      return li;
    })
    : [Object.assign(document.createElement('li'), { className: 'empty', textContent: '친구 코드를 추가하면 게임별 순위를 비교할 수 있어요.' })]));
}

function showOffline(reason) {
  status(`${reason} ${data.syncedAt ? `${when(data.syncedAt)}에 받은 기록이에요.` : '아직 받은 친구 기록이 없어요.'}`);
}

// Online: claim or keep my code, upload my stats, fetch every friend's current records.
// Offline or on any failure: keep showing what was fetched last time.
async function sync() {
  if (!cloud.configured()) return status('온라인 기능을 준비하고 있어요. 지금은 내 기록만 보여요.');
  if (!data.name || syncing) return;
  if (!navigator.onLine) return showOffline('오프라인이에요.');
  syncing = true;
  status('기록을 주고받는 중이에요…');
  try {
    const stats = await localStats();
    if (data.code) await cloud.publish(data.code, data.name, stats);
    else data.code = (await cloud.register(data.name, stats)).code;
    data.publishedStats = JSON.stringify(stats);
    const added = await reconcile(data);
    for (const p of await cloud.fetchPlayers(data.friends)) data.players[p.uid] = p;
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
  $('.name-input').value = data.name ?? '';
  dialog.showModal();
}
$('.name-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('.name-input').value.trim();
  if (!name) return;
  data.name = name.slice(0, 12);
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
  if (!data.code) return say('먼저 이름을 정하면 내 코드가 생겨요.');
  say('찾는 중이에요…');
  try {
    const friend = await cloud.findByCode(code);
    if (!friend) return say('그 코드를 쓰는 사람이 없어요. 코드를 다시 확인해 주세요.');
    if (data.friends.includes(friend.uid)) return say(`${friend.name}님은 이미 친구예요.`);
    await cloud.follow(friend.uid);
    data.friends.push(friend.uid);
    data.linked = [...(data.linked ?? []), friend.uid];
    data.removed = (data.removed ?? []).filter((u) => u !== friend.uid);
    data.players[friend.uid] = friend;
    save(data);
    input.value = '';
    say(`${friend.name}님을 친구로 추가했어요. ${friend.name}님 목록에도 내가 추가돼요.`);
    render();
  } catch {
    say('서버에 연결하지 못했어요. 잠시 뒤 다시 해 주세요.');
  }
});

$('.friends').addEventListener('click', (e) => {
  const btn = e.target.closest('.remove');
  if (!btn) return;
  const uid = btn.dataset.uid;
  if (!confirm(`${data.players[uid]?.name ?? '이 친구'}님을 친구 목록에서 뺄까요?`)) return;
  data.friends = data.friends.filter((u) => u !== uid);
  data.linked = (data.linked ?? []).filter((u) => u !== uid);
  data.removed = [...(data.removed ?? []), uid]; // both notes are deleted on the next online sync
  delete data.players[uid];
  save(data);
  render();
  sync();
});

// ---------- one game's full ranking ----------

$('.games').addEventListener('click', async (e) => {
  const btn = e.target.closest('.more');
  if (!btn) return;
  const game = GAMES.find((g) => g.id === btn.dataset.game);
  $('.detail-title').textContent = game.name;
  const rows = ranking(await everyone(), game.id);
  $('.board').replaceChildren(...rows.map((r) => {
    const li = document.createElement('li');
    li.className = r.isMe ? 'me' : '';
    li.innerHTML = `<span class="r-rank">${r.rank}</span><span class="r-name"></span><span class="r-value">${valueText(game, r.value)}</span>`;
    li.querySelector('.r-name').textContent = r.isMe ? `${r.name} (나)` : r.name;
    return li;
  }));
  show('detail');
  scrollTo(0, 0);
});
$('.detail-back').addEventListener('click', () => show('list'));

addEventListener('online', sync);
addEventListener('offline', () => showOffline('오프라인이에요.'));

show('list');
await render();
if (!data.name) askName();
sync();
navigator.serviceWorker?.register('../sw.js').catch(() => {});
