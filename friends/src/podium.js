// <papadog-podium game="lights" href="../friends/"></papadog-podium>
// Friend podium for a game's start screen: 2nd, 1st and 3rd on blocks of different heights, plus my
// rank below when I'm outside the top three. It takes the page's text colour and font, so it fits every
// game's look. Shows the friend records fetched last time at once, then refreshes them when online.
import { GAMES, ranking } from './records.js';
import { localStats } from './local.js';
import { load, save, updatePlayers } from './store.js';
import * as cloud from './cloud.js';

const STYLE = `
  :host { display: block; color: inherit; font: inherit; margin: 14px 0; }
  .box { border-radius: 14px; padding: 12px 12px 10px; background: color-mix(in srgb, currentColor 6%, transparent); }
  .head { display: flex; align-items: baseline; justify-content: space-between; margin: 0 2px 8px; font-size: 13px; }
  .head b { font-size: 14px; }
  a { color: inherit; opacity: 0.75; text-decoration: underline; text-underline-offset: 3px; font-size: 13px; }
  a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; border-radius: 4px; }
  .stage { display: grid; grid-template-columns: 1fr 1.15fr 1fr; align-items: end; gap: 6px; }
  .spot { display: flex; flex-direction: column; align-items: center; min-width: 0; }
  .who { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 700; }
  .tag { display: none; }
  .me .tag { display: inline-block; margin-left: 4px; padding: 0 5px; border-radius: 99px; font-size: 10px; font-weight: 800; line-height: 16px; vertical-align: 1px;
    background: color-mix(in srgb, currentColor 85%, transparent); }
  .me .tag span { filter: invert(1); }
  .val { font-size: 12px; opacity: 0.75; margin: 1px 0 4px; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .block {
    width: 100%;
    display: grid;
    place-items: center;
    border-radius: 8px 8px 3px 3px;
    background: color-mix(in srgb, currentColor 11%, transparent);
    border-top: 6px solid var(--medal);
    font-size: 22px; font-weight: 800; line-height: 1;
  }
  .me .block { outline: 2px dashed currentColor; outline-offset: -4px; }
  .first { --medal: #e8b931; } .first .block { height: 62px; font-size: 26px; }
  .second { --medal: #aeb8c6; } .second .block { height: 46px; }
  .third { --medal: #c98a52; } .third .block { height: 34px; }
  .empty .block { background: transparent; border-top-style: dashed; opacity: 0.35; }
  .mine { display: flex; align-items: baseline; gap: 10px; margin-top: 10px; padding: 8px 10px; border-radius: 10px;
    background: color-mix(in srgb, currentColor 9%, transparent); font-size: 14px; font-variant-numeric: tabular-nums; }
  .mine b { font-size: 17px; }
  .mine .rest { margin-left: auto; opacity: 0.75; font-size: 13px; }
  .note { margin: 0; font-size: 13px; line-height: 1.5; opacity: 0.85; }
`;

// One fetch of friend records per page load, shared by every podium on the page.
let refreshing = null;
function refreshFriends() {
  const data = load();
  if (refreshing || !cloud.configured() || !navigator.onLine || !data.code || !data.friends.length) return refreshing;
  refreshing = cloud.fetchPlayers(data.friends).then((players) => {
    const fresh = load();
    updatePlayers(fresh, data.friends, players);
    fresh.syncedAt = Date.now();
    save(fresh);
    return true;
  }).catch(() => false);
  return refreshing;
}

class Podium extends HTMLElement {
  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.draw();
    refreshFriends()?.then((changed) => changed && this.isConnected && this.draw());
  }

  async draw() {
    const game = GAMES.find((g) => g.id === this.getAttribute('game'));
    if (!game) return;
    const link = this.getAttribute('href') ?? '../friends/';
    const data = load();
    const root = this.shadowRoot;
    const frame = (inner) => { root.innerHTML = `<style>${STYLE}</style><section class="box" aria-label="친구 순위">${inner}</section>`; };
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

    if (!data.code) {
      return frame(`<p class="note">친구와 순위를 겨뤄 보세요. <a href="${link}">친구 전적</a>에서 내 코드를 만들 수 있어요.</p>`);
    }
    if (!data.friends.length) {
      return frame(`<p class="note">친구 코드를 추가하면 여기에 1·2·3등이 나와요. <a href="${link}">친구 추가하기</a></p>`);
    }

    const stats = await localStats(game.id);
    const players = [{ uid: 'me', isMe: true, name: data.name, stats }, ...data.friends.map((u) => data.players[u]).filter(Boolean)];
    const rows = ranking(players, game.id);
    const mine = rows.find((r) => r.isMe);
    if (rows[0].value === 0) {
      return frame(`<div class="head"><b>친구 순위</b><a href="${link}">전체 보기</a></div>
        <p class="note">아직 아무도 기록이 없어요. 첫 1등이 되어 보세요.</p>`);
    }
    // Only players with a record stand on the podium; nobody is "first" with nothing.
    const placed = rows.filter((r) => r.value > 0);
    const val = (r) => `${r.value.toLocaleString()}${game.unit}`;
    const spot = (r, place) => r
      ? `<div class="spot ${place}${r.isMe ? ' me' : ''}"><span class="who">${esc(r.name)}</span><span class="tag"><span>나</span></span>
           <span class="val">${val(r)}</span><div class="block" aria-label="${r.rank}등">${r.rank}</div></div>`
      : `<div class="spot ${place} empty"><span class="who">&nbsp;</span><span class="val">&nbsp;</span><div class="block"></div></div>`;
    const myLine = mine.value === 0
      ? '<div class="mine"><span>나</span><span class="rest">아직 기록이 없어요</span></div>'
      : mine.rank > 3 ? `<div class="mine"><span>나</span><b>${mine.rank}위</b><span class="rest">${val(mine)} / ${rows.length}명 중</span></div>` : '';
    frame(`
      <div class="head"><b>친구 순위</b><a href="${link}">전체 보기</a></div>
      <div class="stage">${spot(placed[1], 'second')}${spot(placed[0], 'first')}${spot(placed[2], 'third')}</div>
      ${myLine}`);
  }
}

customElements.define('papadog-podium', Podium);
