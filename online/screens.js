// The screens the games played together share: the room list, lobby, "game in progress" and waiting
// notices, messages, and the drawing that changes only what differs. Styles: screens.css.
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const meTag = '<span class="me-tag">나</span>';
// 이/가 after a name: by the last syllable, or by how its last digit is read (일, 삼, 육, 칠, 팔, 영 end in a consonant).
export const 이가 = (name) => {
  const last = name.at(-1);
  if (/[0-9]/.test(last)) return '013678'.includes(last) ? '이' : '가';
  const c = last.charCodeAt(0) - 0xac00;
  return c >= 0 && c < 11172 && c % 28 ? '이' : '가';
};

// The title on every screen inside a room is the room's name.
let roomTitle = '';
export const setTitle = (t) => { roomTitle = t; };
export const bar = (title = roomTitle) => `<header class="bar"><button class="back" data-act="back" aria-label="게임 목록">‹</button><h1>${title}</h1><button class="pill" data-act="rules">규칙</button></header>`;

// ---------- rooms ----------
// The game's words on the shared screens: { name, intro (lobby), practice: { label, note } }.
let game = {};
export const setGame = (g) => { game = g; };

// rooms: [{ id, name, empty, count, status }], or null while they load or when offline (then `note`
// says so). Practice works either way.
const roomState = (r) => (r.empty ? '빈방' : `${r.status === 'lobby' ? '대기 중' : '게임 중'} <span class="num">${r.count}</span>명`);
export const roomList = (rooms, note = '') => `<div class="screen">${bar('')}
  <section class="intro"><h2>${game.name}</h2><p>방을 골라 들어가요. 같은 방에 있는 사람끼리 게임해요.</p></section>
  <div class="practice"><button class="secondary" data-act="practice">${game.practice.label}</button><p class="caption">${game.practice.note}</p></div>
  ${rooms ? `<ul class="rooms">${rooms.map((r) => `<li><button class="room ${r.empty ? 'empty' : ''}" data-room="${r.id}"><span class="rname">${esc(r.name)}</span><span class="rstate">${roomState(r)}</span></button></li>`).join('')}</ul>`
    : `<p class="caption rooms-note">${note}</p>`}</div>`;

// Practice: choosing the computers' level (levels: [{ id, name, note }]), in the look of the room list.
export const levels = (list) => `<div class="screen">${bar()}
  <section class="intro"><h2>난이도</h2><p>컴퓨터가 얼마나 잘할지 골라요.</p></section>
  <ul class="rooms levels">${list.map((l) => `<li><button class="room" data-act="level" data-level="${l.id}"><span class="rname">${l.name}</span><span class="rstate">${l.note}</span></button></li>`).join('')}</ul></div>`;

// ---------- lobby, notices ----------
// members: [{ name, me, pending }] in arrival order; seats: most players in a game.
export function lobby({ members, canStart, caption, seats }) {
  const rows = [];
  for (let i = 0; i < seats; i++) {
    const m = members[i];
    rows.push(m
      ? `<li class="${m.pending ? 'pending' : ''}"><span class="ord num">${i + 1}</span><span class="who">${esc(m.name)}${m.me ? meTag : ''}</span><span class="state">${m.pending ? '연결 중' : ''}</span></li>`
      : `<li class="empty"><span class="ord num">${i + 1}</span><span class="who">빈자리</span><span></span></li>`);
  }
  return `<div class="screen">${bar('')}
    <section class="intro"><h2>${esc(roomTitle)}</h2><p>${game.intro}</p></section>
    <div class="roster-head"><b>대기실</b><span class="num">${Math.min(members.length, seats)}/${seats}</span></div>
    <ul class="roster">${rows.join('')}</ul>
    <div class="lobby-foot"><button class="primary" data-act="start" ${canStart ? '' : 'disabled'}>시작</button><p class="caption">${caption}</p></div></div>`;
}

const peek = (names) => `<div class="peek"><div class="peek-head"><b>지금 게임</b><span>${names.length}명</span></div><ul>${names.map((n) => `<li><span>${esc(n)}</span></li>`).join('')}</ul></div>`;

export const busy = (names) => `<div class="screen">${bar()}
  <section class="notice"><h2>이전 게임이 진행 중입니다</h2><p>끝나면 새 대기실이 열리고 자동으로 들어가요. 그동안 지켜보거나 기다릴 수 있어요. 이 화면을 열어 두세요.</p>${peek(names)}</section>
  <div class="choices"><button class="primary" data-act="watch">관전하기</button><button class="secondary" data-act="wait">그냥 기다리기</button></div></div>`;

export const waiting = (names) => `<div class="screen">${bar()}
  <section class="notice"><div class="wait-dot" aria-hidden="true"></div><h2>다음 게임을 기다리는 중</h2><p>지금 게임이 끝나면 자동으로 대기실에 들어가요. 이 화면을 열어 두세요.</p>${peek(names)}</section>
  <div class="choices"><button class="secondary" data-act="watch">관전하기로 바꾸기</button></div></div>`;

export const message = (title, text = '', button = '') => `<div class="screen">${bar()}
  <section class="notice">${title ? `<h2>${title}</h2>` : ''}<p class="${title ? '' : 'checking'}">${text}</p></section>
  ${button ? `<div class="choices">${button}</div>` : ''}</div>`;

// ---------- drawing ----------
// Puts html into el by changing only what differs (text, attributes, nodes that come or go), so a
// screen redrawn every second for its clock keeps its elements: "My Turn !", a result sheet or a
// held card are not rebuilt, and their entrance animations do not replay.
export function draw(el, html) {
  const next = document.createElement(el.tagName);
  next.innerHTML = html;
  patch(el, next);
}
function patch(from, to) {
  const a = [...from.childNodes];
  const b = [...to.childNodes];
  b.forEach((y, i) => {
    const x = a[i];
    if (!x) from.appendChild(y);
    else if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) from.replaceChild(y, x);
    else if (x.nodeType === Node.TEXT_NODE) { if (x.data !== y.data) x.data = y.data; }
    else if (x.nodeType === Node.ELEMENT_NODE) {
      for (const { name } of [...x.attributes]) if (!y.hasAttribute(name)) x.removeAttribute(name);
      for (const { name, value } of [...y.attributes]) if (x.getAttribute(name) !== value) x.setAttribute(name, value);
      patch(x, y);
    }
  });
  for (let i = b.length; i < a.length; i++) a[i].remove();
}
