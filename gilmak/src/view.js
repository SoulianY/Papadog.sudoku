// 길막기 screens (a score strip on top, the board, the controls below; look: "동글 도트" — round
// lavender squares on white, a purple round face for me, a pink rounded-square face for the other). Everything is drawn
// the way the viewer sees it: their own goal row at the top (the second player sees the board turned
// round). main.js turns engine squares into these view squares.
import { esc, bar, meTag } from '../../online/screens.js';

export const C = { me: '#6c5ce7', meSoft: '#e3defd', opp: '#ff6b9a', oppSoft: '#ffe0ea', dot: '#f3f1fb', alarm: '#e0383e', ink: '#141820' };
// Board geometry: cell, groove between cells, wall thickness.
const CELL = 34;
const G = 9;
const T = 9;
export const SIZE = 9 * CELL + 8 * G;
const P0 = (i) => i * (CELL + G); // left / top of square i
const MID = (i) => P0(i) + CELL / 2; // centre of square i
const IX = (i) => i * (CELL + G) - G / 2; // the groove before square i

// The view square nearest to a point on the board, and the groove crossing nearest to it.
export const squareAt = (x, y) => [Math.min(8, Math.max(0, Math.floor(y / (CELL + G)))), Math.min(8, Math.max(0, Math.floor(x / (CELL + G))))];
export const crossingAt = (x, y) => [y, x].map((v) => Math.min(7, Math.max(0, Math.round((v + G / 2) / (CELL + G)) - 1)));
export const centre = ([r, c]) => [MID(c), MID(r)];

function wallRect({ r, c, o }, t = T) {
  const len = 2 * CELL + G;
  return o === 'h' ? { x: P0(c), y: IX(r + 1) - t / 2, w: len, h: t } : { x: IX(c + 1) - t / 2, y: P0(r), w: t, h: len };
}
function wall(w, who) {
  const r = wallRect(w);
  const h = w.o === 'h';
  let s = `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="${Math.min(r.w, r.h) / 2}" fill="${who === 'me' ? C.me : C.opp}"/>`;
  if (who === 'opp') { // shape cue as well as colour: three white dots
    for (const f of [0.25, 0.5, 0.75]) s += `<circle cx="${h ? r.x + r.w * f : r.x + r.w / 2}" cy="${h ? r.y + r.h / 2 : r.y + r.h * f}" r="1.9" fill="#fff"/>`;
  } else { // a soft shine
    s += h ? `<rect x="${r.x + 6}" y="${r.y + 2}" width="${r.w * 0.35}" height="2.2" rx="1.1" fill="#fff" opacity=".45"/>`
      : `<rect x="${r.x + 2}" y="${r.y + 6}" width="2.2" height="${r.h * 0.35}" rx="1.1" fill="#fff" opacity=".45"/>`;
  }
  return s;
}
// A small smiling face (white eyes and mouth, pink cheeks) for a piece of radius r at (x, y).
const face = (x, y, r) => `<circle cx="${x - r * 0.34}" cy="${y - r * 0.08}" r="${r * 0.13}" fill="#fff"/><circle cx="${x + r * 0.34}" cy="${y - r * 0.08}" r="${r * 0.13}" fill="#fff"/>`
  + `<path d="M${x - r * 0.22} ${y + r * 0.24}q${r * 0.22} ${r * 0.2} ${r * 0.44} 0" fill="none" stroke="#fff" stroke-width="${r * 0.1}" stroke-linecap="round"/>`
  + `<circle cx="${x - r * 0.6}" cy="${y + r * 0.22}" r="${r * 0.13}" fill="#ffc2d1"/><circle cx="${x + r * 0.6}" cy="${y + r * 0.22}" r="${r * 0.13}" fill="#ffc2d1"/>`;
// Me: a round face. The other player: a rounded-square face (shape as well as colour).
const pawnMe = (x, y, r, ring = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.me}" ${ring ? `stroke="#fff" stroke-width="${ring}"` : ''}/>${face(x, y, r)}`;
const pawnOpp = (x, y, r, ring = 0) => `<rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" rx="${r * 0.62}" fill="${C.opp}" ${ring ? `stroke="#fff" stroke-width="${ring}"` : ''}/>${face(x, y, r)}`;
export const icon = (who, size = 16) => `<svg class="pico" width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true">${who === 'me' ? pawnMe(10, 10, 9, 1.5) : pawnOpp(10, 10, 8.2, 1.5)}</svg>`;

// b: { me: [r, c], opp: [r, c], walls: [{ r, c, o, who }], targets: [[r, c]], preview: { r, c, o, bad } }
export function board(b) {
  let out = `<svg class="board" viewBox="0 0 ${SIZE} ${SIZE}" role="img" aria-label="길막기 판"><rect width="${SIZE}" height="${SIZE}" fill="#fff"/>`;
  for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
    out += `<circle cx="${MID(c)}" cy="${MID(r)}" r="${CELL / 2}" fill="${r === 0 ? C.meSoft : r === 8 ? C.oppSoft : C.dot}"/>`;
  }
  for (const [r, c] of b.targets ?? []) out += `<circle cx="${MID(c)}" cy="${MID(r)}" r="9" fill="${C.me}" fill-opacity="0.18"/><circle cx="${MID(c)}" cy="${MID(r)}" r="5" fill="${C.me}"/>`;
  for (const w of b.walls) out += wall(w, w.who);
  if (b.preview) {
    const r = wallRect(b.preview, T + 4);
    const col = b.preview.bad ? C.alarm : C.me;
    out += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="${Math.min(r.w, r.h) / 2}" fill="${col}" fill-opacity="0.35" stroke="${col}" stroke-width="2" stroke-dasharray="5 3"/>`;
    const X = IX(b.preview.c + 1);
    const Y = IX(b.preview.r + 1);
    out += `<path d="M${X - 30} ${Y}H${X - 23}M${X + 23} ${Y}H${X + 30}M${X} ${Y - 30}V${Y - 23}M${X} ${Y + 23}V${Y + 30}" stroke="${C.ink}" stroke-width="2"/>`;
  }
  out += pawnOpp(MID(b.opp[1]), MID(b.opp[0]), CELL * 0.41) + pawnMe(MID(b.me[1]), MID(b.me[0]), CELL * 0.44);
  return `${out}</svg>`;
}

// The score strip: { me: { name, walls, active, away }, opp: {…}, clock: { text, label, who, low } | null,
//   end: { won, label } | null, t: 0–100 (time left), myTurn }
export function score(sc) {
  const side = (who, p) => `<div class="side ${who} ${p.active ? 'active' : ''}">
    <span class="sname">${icon(who)}<span>${esc(p.name)}</span>${p.away ? '<span class="away-t">자리 비움</span>' : ''}</span><span class="wcount">벽 <b class="num">${p.walls}</b></span></div>`;
  const center = sc.end
    ? `<div class="clock end ${sc.end.won ? 'w' : 'l'}"><b>${sc.end.won ? '이겼어요' : '졌어요'}</b><small>${sc.end.label}</small></div>`
    : sc.clock ? `<div class="clock ${sc.clock.who} ${sc.clock.low ? 'low' : ''}"><b class="num">${sc.clock.text}</b><small>${sc.clock.label}</small></div>`
      : '<div class="clock"></div>';
  return `<section class="score">${side('me', sc.me)}${center}${side('opp', sc.opp)}${sc.clock && !sc.end ? `<i class="tb ${sc.clock.who} ${sc.clock.low ? 'low' : ''}" style="--t:${sc.t}%"></i>` : ''}${sc.myTurn ? '<div class="myturn" role="status"><span>My Turn !</span></div>' : ''}</section>`;
}

const arrow = (d, label, dir, off) => `<button class="nudge" data-act="nudge" data-dir="${dir}" aria-label="${label}" ${off ? 'disabled' : ''}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;

// The controls under the board: mode 'move' | 'wall'; active: my turn; wallsLeft; preview chosen (wall mode)
export function controls({ mode, active, wallsLeft, preview, canPlace }) {
  if (mode === 'wall' && active) {
    const off = !preview;
    return `<div class="pad">${arrow('M10 3L5 8l5 5', '왼쪽으로', 'l', off)}${arrow('M3 10l5-5 5 5', '위로', 'u', off)}${arrow('M3 6l5 5 5-5', '아래로', 'd', off)}${arrow('M6 3l5 5-5 5', '오른쪽으로', 'r', off)}`
      + `<button class="nudge rot" data-act="turn" aria-label="방향 바꾸기" ${off ? 'disabled' : ''}><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M14.5 9A5.5 5.5 0 1 1 9 3.5h3M10.5 1l2 2.5-2 2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>${preview?.o === 'v' ? '가로' : '세로'}</button></div>`
      + `<div class="confirm"><button class="secondary" data-act="cancel">취소</button><button class="primary" data-act="place" ${canPlace ? '' : 'disabled'}>여기 놓기</button></div>`;
  }
  const off = active ? '' : 'disabled';
  return `<div class="mode"><button class="m ${mode === 'move' ? 'on' : ''}" data-act="move" aria-pressed="${mode === 'move'}" ${off}>${icon('me')}말</button>`
    + `<button class="m ${mode === 'wall' ? 'on' : ''}" data-act="wall" aria-pressed="${mode === 'wall'}" ${active && wallsLeft ? '' : 'disabled'}><svg width="22" height="16" viewBox="0 0 22 16" aria-hidden="true"><rect x="1" y="6" width="20" height="4" rx="2" fill="currentColor"/></svg>벽 <b class="num">${wallsLeft}</b></button></div>`;
}

// The whole game screen. g: { score, board, goalTop, goalBottom, howto, bad, dock }
export const game = (g) => `<div class="screen game">${bar()}${score(g.score)}
  <div class="boardwrap"><div class="bframe"><span class="goal top">${icon('me', 11)}${esc(g.goalTop)}</span>${board(g.board)}<span class="goal bot">${icon('opp', 11)}${esc(g.goalBottom)}</span></div></div>
  <p class="howto ${g.bad ? 'bad' : ''}" aria-live="polite">${g.howto}</p>${g.dock}</div>`;

// 혼자하기: choosing the computer's level (levels: [{ id, name }]), in the look of the room list.
const LEVEL_NOTE = { easy: '이제 막 배우는 중이라면', normal: '내 수에 맞받아쳐요', hard: '여러 수 앞을 내다봐요' };
export const levels = (list) => `<div class="screen">${bar()}
  <section class="intro"><h2>난이도</h2><p>컴퓨터가 얼마나 잘 둘지 골라요.</p></section>
  <ul class="rooms levels">${list.map((l) => `<li><button class="room" data-act="level" data-level="${l.id}"><span class="rname">${l.name}</span><span class="rstate">${LEVEL_NOTE[l.id]}</span></button></li>`).join('')}</ul></div>`;

export const watchBox = (text) => `<div class="watchbox">${text}</div>`;
export const endButtons = (practice, secs) => (practice
  ? '<div class="confirm"><button class="secondary" data-act="back">방 목록</button><button class="primary" data-act="again">한 판 더</button></div>'
  : `<div class="watchbox"><span class="num">${secs}</span>초 뒤 새 대기실에 자동으로 들어가요</div>`);

export const rules = () => `<div class="shade" data-act="close"><article class="sheet" role="dialog" aria-label="규칙">
  <header><h2>규칙</h2><button class="close" data-act="close">닫기</button></header>
  <p>내 말을 맞은편 끝줄(위쪽 보라 줄)에 먼저 보내면 이겨요. 누가 먼저 둘지는 추첨해요.</p>
  <h3>차례마다 하나</h3>
  <p><b>말 옮기기</b>: 위·아래·옆으로 한 칸. 벽은 못 지나가요. 상대 말이 바로 앞에 있으면 뛰어넘고, 그 뒤가 막혔으면 옆으로 비껴가요.</p>
  <p style="margin-top:6px"><b>벽 놓기</b>: 칸 두 개 길이의 벽을 칸 사이에 가로나 세로로. 한 사람에 10개. 벽끼리 겹치거나 엇갈릴 수 없어요. 누구의 길도 완전히 막을 수는 없어서, 어딘가는 끝줄까지 나갈 길을 남겨야 해요.</p>
  <h3>시간</h3>
  <p>한 수에 1분. 지나면 말이 가장 짧은 길로 한 칸 저절로 가요. 앱을 벗어나 응답이 없으면 자리 비움이 되고, 그 사람 차례는 10초 뒤 저절로 가요.</p>
</article></div>`;

export { meTag };
