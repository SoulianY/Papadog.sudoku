// Screens as HTML strings. main.js decides what to show; this only draws it.
import { cukesOf } from './engine.js';

const INK = '#141820';
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Card colour by how many cucumbers it is worth.
const band = (n) => (n === 1 ? ['--b1', '#fff'] : n <= 5 ? ['--b2', '#fff'] : n <= 9 ? ['--b3', INK] : n <= 11 ? ['--b4', INK] : n <= 14 ? ['--b5', '#fff'] : ['--b6', '#fff']);
const short = (name) => name.split(' ').slice(1).join(' ') || name;
// 이/가 after a name: by the last syllable, or by how its last digit is read (일, 삼, 육, 칠, 팔, 십 end in a consonant).
const 이가 = (name) => {
  const last = name.at(-1);
  if (/[0-9]/.test(last)) return '013678'.includes(last) ? '이' : '가';
  const c = last.charCodeAt(0) - 0xac00;
  return c >= 0 && c < 11172 && c % 28 ? '이' : '가';
};
const 받침 = (n) => [1, 3, 6, 7, 8, 10, 11, 13].includes(n); // numbers read with a final consonant
const 를 = (n) => (받침(n) ? '을' : '를');
const 는 = (n) => (받침(n) ? '은' : '는');
export const 예요 = (n) => (받침(n) ? '이에요' : '예요');

// One card: colour, big number, white strip with its cucumbers (a 1 shows ×2).
export function card(n) {
  const [fill, text] = band(n);
  const c = cukesOf(n);
  let strip = '';
  if (c === 0) strip = `<text x="25" y="61.5" text-anchor="middle" font-size="10.5" font-weight="800" fill="${INK}">×2</text>`;
  else {
    const w = 4.6, g = 2.4, x0 = 25 - (c * w + (c - 1) * g) / 2;
    for (let i = 0; i < c; i++) strip += `<rect x="${(x0 + i * (w + g)).toFixed(2)}" y="52.5" width="${w}" height="10" rx="2.3" fill="#2fa24e" stroke="${INK}" stroke-width="0.8" class="pip"/>`;
  }
  return `<svg class="card" viewBox="0 0 50 72" role="img" aria-label="${n}, 오이 ${c}개"><rect x="1.25" y="1.25" width="47.5" height="69.5" rx="7" fill="var(${fill})" stroke="${INK}" stroke-width="2.5" class="face"/>`
    + `<text x="25" y="37" text-anchor="middle" font-size="${n > 9 ? 24 : 27}" font-weight="800" fill="${text}" letter-spacing="-1" class="n">${n}</text>`
    + `<rect x="6" y="49" width="38" height="16" rx="4" fill="#fff"/>${strip}</svg>`;
}
// The back of a card, for a hand turned face down.
const back = `<svg class="card" viewBox="0 0 50 72" role="img" aria-label="덮은 카드"><rect x="1.25" y="1.25" width="47.5" height="69.5" rx="7" fill="#2b3340" stroke="${INK}" stroke-width="2.5" class="face"/>`
  + '<rect x="6" y="6" width="38" height="60" rx="4" fill="none" stroke="#fff" stroke-opacity="0.28" stroke-width="1.5"/></svg>';
const chip = (n, won) => `<span class="chip ${won ? 'won' : ''}" style="background:var(${band(n)[0]});color:${band(n)[1]}">${n}</span>`;
const slots = (k) => `<span class="slots" aria-label="오이 ${k}개, 5개면 탈락">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < k ? 'on' : i === 4 && k === 4 ? 'edge' : ''}"></i>`).join('')}</span>`;
const meTag = '<span class="me-tag">나</span>';

// The title on every screen inside a room is the room's name.
let roomTitle = '오이 다섯 개';
export const setTitle = (t) => { roomTitle = t; };
export const bar = (title = roomTitle) => `<header class="bar"><button class="back" data-act="back" aria-label="게임 목록">‹</button><h1>${title}</h1><button class="pill" data-act="rules">규칙</button></header>`;

// ---------- rooms ----------
// rooms: [{ id, name, state }] — state: '빈방' | '대기 중 3명' | '게임 중 4명'
// rooms: null while they load or when offline (then `note` says so). 혼자 연습하기 works either way.
export const roomList = (rooms, note = '') => `<div class="screen">${bar('')}
  <section class="intro"><h2>오이 다섯 개</h2><p>방을 골라 들어가요. 같은 방에 있는 사람끼리 게임해요.</p></section>
  <div class="practice"><button class="secondary" data-act="practice">혼자 연습하기</button><p class="caption">컴퓨터 5명과 해요. 인터넷이 없어도 돼요.</p></div>
  ${rooms ? `<ul class="rooms">${rooms.map((r) => `<li><button class="room ${r.empty ? 'empty' : ''}" data-room="${r.id}"><span class="rname">${esc(r.name)}</span><span class="rstate">${r.state}</span></button></li>`).join('')}</ul>`
    : `<p class="caption rooms-note">${note}</p>`}</div>`;

// ---------- lobby, notices ----------
// members: [{ name, me, pending }] in arrival order.
export function lobby({ members, canStart, caption }) {
  const rows = [];
  for (let i = 0; i < 6; i++) {
    const m = members[i];
    rows.push(m
      ? `<li class="${m.pending ? 'pending' : ''}"><span class="ord num">${i + 1}</span><span class="who">${esc(m.name)}${m.me ? meTag : ''}</span><span class="state">${m.pending ? '연결 중' : ''}</span></li>`
      : `<li class="empty"><span class="ord num">${i + 1}</span><span class="who">빈자리</span><span></span></li>`);
  }
  return `<div class="screen">${bar('')}
    <section class="intro"><h2>${esc(roomTitle)}</h2><p>마지막 트릭을 가져가면 오이를 받아요. 오이 5개면 탈락, 끝까지 남은 한 명이 이겨요.</p></section>
    <div class="roster-head"><b>대기실</b><span class="num">${Math.min(members.length, 6)}/6</span></div>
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

// ---------- table ----------
// seat: { name, cukes, cards, me, turn, t, out, away, online, pending }
function seat(s) {
  const cls = ['seat', s.turn && 'turn', s.out && 'out', s.away && 'away', s.pending && 'pending'].filter(Boolean).join(' ');
  const me = s.me ? meTag : '';
  const dot = s.out || s.pending ? '' : s.away ? '<i class="presence away" title="자리 비움"></i>'
    : s.online ? '<i class="presence" title="연결됨"></i>' : '';
  const row = s.pending ? '<div class="row">&nbsp;</div>'
    : s.out ? `<div class="row"><span>탈락</span><span class="left">${me}</span></div>`
      : `<div class="row">${slots(s.cukes)}<span class="left num">${me}${s.away ? `<span class="away-t">비움</span>${s.me ? '' : ` ${s.cards}장`}` : `${s.cards}장`}</span></div>`;
  return `<div class="${cls}" style="${s.turn ? `--t:${s.t}%` : ''}" aria-label="${esc(s.name)}${s.away ? ', 자리 비움' : ''}">${dot}<span class="who" title="${esc(s.name)}">${esc(s.name)}</span>${row}</div>`;
}

// t: { round, trickNo, seats, plays: [{ name, card, auto }], waiting: [name], top, now (text in the next slot),
//      prev: { cards, won, taker } | null, right (html at the right of the status line), cls, mine (html) }
export function table(t) {
  const cells = t.plays.map((p, i) => `<div class="play ${i === t.top ? 'top' : ''} ${p.auto ? 'auto' : ''}">${card(p.card)}<span class="by">${esc(short(p.name))}</span></div>`);
  t.waiting.forEach((w, i) => cells.push(`<div class="play"><div class="slot ${i === 0 && t.now ? 'now' : ''}">${i === 0 && t.now ? t.now : ''}</div><span class="by">${esc(short(w))}</span></div>`));
  const prev = t.prev
    ? `<div class="prev"><span class="label">직전 트릭</span><span class="minis">${t.prev.cards.map((c, i) => chip(c, i === t.prev.won)).join('')}</span><span class="taker"><b>${esc(short(t.prev.taker))}</b> 가져감</span></div>`
    : '<div class="prev"><span class="label">직전 트릭</span><span>이번 라운드 첫 트릭이에요</span></div>';
  return `<div class="screen table ${t.cls ?? ''}">${bar()}
    <div class="status"><span><b class="num">${t.round}</b>라운드 <span style="margin-left:6px">트릭 <b class="num">${t.trickNo}</b>/7</span></span>${t.right ?? ''}</div>
    <section class="seats" aria-label="자리(내는 순서)">${t.seats.map(seat).join('')}${t.myTurn ? '<div class="myturn" role="status"><span>My Turn !</span></div>' : ''}</section>
    <section class="zone"><div class="zone-head"><b>이번 트릭</b><span>높거나 같으면 나중 카드가 이겨요</span></div>
      ${t.taken ? `<div class="taken" role="status"><b>${esc(t.taken)}</b>${이가(t.taken)} 가져가요</div>` : ''}
      <div class="trick" style="--n:${cells.length}">${cells.join('')}</div></section>
    ${prev}${t.mine}</div>`;
}

// My hand. active: my turn (cards I may play are raised, the rest greyed). picked: index of the
// card tapped once. The lowest card is marked only when it matters (someone has led).
// covered: the hand is face down, except the card held down (peek).
export function hand(cards, { top = 0, active = false, picked = null, covered = false, peek = null } = {}) {
  return `<div class="hand ${active ? 'active' : 'idle'} ${covered ? 'covered' : ''}">${cards.map((c, i) => {
    if (covered) {
      const cls = ['h', active ? (i === 0 || c >= top ? 'can' : 'cannot') : '', i === peek ? 'peek' : ''].filter(Boolean).join(' ');
      return `<button class="${cls}" data-i="${i}">${card(c)}${back}<span class="tag"></span></button>`;
    }
    const can = active && (i === 0 || c >= top);
    const low = active && i === 0 && top > 0;
    const cls = ['h', active ? (can ? 'can' : 'cannot') : '', low ? 'low' : '', i === picked ? 'picked' : ''].filter(Boolean).join(' ');
    const tag = i === picked ? '내기' : low ? '가장 낮은' : '';
    return `<button class="${cls}" data-i="${i}" ${active ? '' : 'tabindex="-1"'}>${card(c)}<span class="tag">${tag}</span></button>`;
  }).join('')}</div>`;
}

const LEAVE = '<p class="leave">앱을 벗어나면 자리 비움이 되고 카드가 자동으로 나가요</p>';
const coverButton = (covered) => `<button class="pill cover" data-act="cover" aria-pressed="${covered}">${covered ? '카드 펴기' : '카드 덮기'}</button>`;
export const mine = ({ title, secs, t, note, handHtml, muted, covered, leave = true }) => `<section class="mine">
  <div class="turn-line"><h2 ${muted ? 'style="font-size:16px"' : ''}>${title}</h2><span class="turn-right">${coverButton(covered)}${secs == null ? '' : `<span class="secs num" ${muted ? 'style="color:var(--ink-soft)"' : ''}>${secs}<small>초</small></span>`}</span></div>
  ${t == null ? '' : `<div class="timebar" style="--t:${t}%"></div>`}
  <p class="howto" aria-live="polite">${note}</p>${handHtml}${leave ? LEAVE : ''}</section>`;

export const lostLine = (handHtml) => `<section class="mine"><div class="turn-line"><h2 class="lost-h" role="status">다시 연결하는 중이에요</h2></div>
  <p class="howto">그동안 내 차례는 자동으로 나가요.</p>${handHtml}</section>`;

export const spectate = (first, second = '이 게임이 끝나면 다음 게임 대기실에 자동으로 들어가요.') =>
  `<section class="spectate"><p>${first}</p><p>${second}</p><button class="pill" data-act="rules">규칙 보기</button></section>`;

export const turnNote = (name, secs) => `<span class="st-right">${name ? `<span class="st-turn">${esc(short(name))} 차례 <b class="num">${secs}초</b></span>` : ''}<span class="watch">관전 중</span></span>`;

export const howtoTurn = (top) => (top ? `<b>${top} 이상</b>을 내거나 <b>가장 낮은 카드</b>를 내요. 카드를 누르고 한 번 더 누르면 나가요.`
  : '아무 카드나 낼 수 있어요. 카드를 누르고 한 번 더 누르면 나가요.');
export const cannot = (n, top) => `<b>${n}</b>${는(n)} ${top}보다 낮고 가장 낮은 카드도 아니라 못 내요.`;
export const coveredNote = '카드를 덮었어요. 누르고 있는 동안 보이고, 두 번 톡 하면 나가요.';
export const picked = (n) => `<b>${n}</b>${를(n)} 골랐어요. 한 번 더 누르면 내요.`;

// ---------- sheets ----------
export const rules = () => `<div class="shade" data-act="close"><article class="sheet" role="dialog" aria-label="규칙">
  <header><h2>규칙</h2><button class="close" data-act="close">닫기</button></header>
  <p>라운드마다 7장씩 받고 7번 냅니다. <b>마지막 트릭</b>을 가져간 사람만 오이를 받고, 다음 라운드를 먼저 내요. 오이 5개면 탈락, 마지막 한 명이 이겨요.</p>
  <h3>카드 내는 법</h3>
  <p>지금 최고와 <b>같거나 높은 카드</b>, 아니면 <b>손의 가장 낮은 카드</b>. 같으면 나중에 낸 카드가 이겨요.</p>
  <div class="demo"><div>${card(9)}<span>최고</span></div><div class="vs">→</div>
    <div class="ok">${card(2)}<span>가장 낮은</span></div><div class="no">${card(7)}<span>못 냄</span></div><div class="ok">${card(9)}<span>같음</span></div><div class="ok">${card(13)}<span>높음</span></div></div>
  <h3>마지막 트릭의 오이</h3>
  <p>이긴 카드 아래에 그려진 만큼 받아요.</p>
  <div class="bands">${[[1, '1'], [3, '2–5'], [7, '6–9'], [10, '10–11'], [13, '12–14'], [15, '15']].map(([c, l]) => `<div>${card(c)}<span>${l}</span></div>`).join('')}</div>
  <div class="note">${card(1)}<span>마지막 트릭에 <b>1</b>이 나오면 받는 오이가 두 배예요.</span></div>
  <h3>탈락</h3>
  <div class="out-line"><span class="big-slots"><i></i><i></i><i></i><i></i><i class="over"></i></span><span>5개째를 받으면 탈락해요.</span></div>
  <h3>시간</h3>
  <p>차례마다 30초. 시간이 지나면 가장 낮은 카드가 자동으로 나가요. 앱을 벗어나 응답이 없으면 자리 비움이 되고, 그 사람 차례는 10초 뒤 자동으로 나가요.</p>
</article></div>`;

// last: engine's round result; names: uid → name; nextRound: number
export function roundEnd(last, names, nextRound) {
  const taker = names[last.taker];
  const math = last.gain === 0 ? '<span>1이 이겨서 오이 0개</span>'
    : `<span>${last.card}${는(last.card)} 오이 ${cukesOf(last.card)}개</span>${last.double ? '<span class="x2">1이 나와서 ×2</span>' : ''}<span>+${last.gain}</span>`;
  const won = last.plays.reduce((w, p, i) => (p.card >= last.plays[w].card ? i : w), 0);
  return `<div class="shade"><article class="sheet result" role="dialog" aria-label="라운드 끝">
  <h2>${esc(taker)}${이가(taker)}<br>마지막 트릭을 가져갔어요</h2>
  <div class="last7">${last.plays.map((p, i) => `<div class="p ${i === won ? 'won' : ''}">${card(p.card)}<span>${esc(short(names[p.uid]))}</span></div>`).join('')}</div>
  <div class="math">${math}</div>
  <p class="gain">오이 <b class="num">${last.from}</b> → <b class="num">${last.to}</b></p>
  ${last.out ? '<span class="outmark">탈락</span>' : ''}
  ${last.next ? `<p class="lead-next">${nextRound}라운드는 <b>${esc(names[last.next])}</b>부터 내요</p>${last.out ? `<p class="next">${esc(short(taker))}${이가(short(taker))} 탈락해 그다음 자리부터예요</p>` : ''}` : ''}
  </article></div>`;
}

// standing: [{ name, me, note }] best first
// foot: what comes next (the countdown to the new lobby, or buttons after a practice game)
export const gameOver = (winner, rounds, standing, foot) => `<div class="shade"><article class="sheet result" role="dialog" aria-label="게임 끝">
  <span class="win-pill">승리</span><h2>${esc(winner)}</h2><p class="sub">${rounds}라운드 끝에 혼자 남았어요</p>
  <ol class="standing">${standing.map((p, i) => `<li class="${i ? '' : 'first'}"><span class="ord num">${i + 1}</span><span class="who">${esc(p.name)}${p.me ? meTag : ''}</span><span class="r">${p.note}</span></li>`).join('')}</ol>
  ${foot}</article></div>`;
export const nextLobby = (secs) => `<p class="next"><span class="num">${secs}</span>초 뒤 새 대기실에 자동으로 들어가요</p>`;
export const practiceAgain = '<div class="choices"><button class="primary" data-act="again">다시 하기</button><button class="secondary" data-act="back">방 목록</button></div>';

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
