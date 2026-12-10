// 오이 다섯 개 rules, as a pure function of (seed, seating order, set of moves).
// Every device runs this on the same inputs and so sees the same table: there is no host.
//
// Cards 1–15, four of each. Each round every player still in gets 7 cards and plays 7 tricks.
// On your turn play a card equal to or higher than the best card in the trick, or your lowest card.
// The best card takes the trick (a tie goes to the later card) and its player leads the next one.
// Only the taker of the 7th trick gets cucumbers: cukesOf(winning card), doubled if a 1 was in that
// trick. 5 or more cucumbers and you are out; the last player left wins. The taker of the 7th trick
// leads the next round (if they went out, the next player still in after them).
//
// A move is { id, parent, kind, uid, by, card? }: `parent` is the id of the move before it ('' for
// the first), `uid` the player whose turn it is, `by` the device that sent it. kind 'play' is the
// player's own card (by == uid). kind 'auto' is the lowest card, sent when time ran out — by the
// player's own device, or by another device for a player who is gone (that player is then "away").

export const VER = 2;
export const HAND = 7;

export const cukesOf = (n) => (n === 1 ? 0 : n <= 5 ? 1 : n <= 9 ? 2 : n <= 11 ? 3 : n <= 14 ? 4 : 5);

function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The 60 cards of a round, shuffled the same way on every device.
export function deck(seed, round) {
  const cards = [];
  for (let n = 1; n <= 15; n++) cards.push(n, n, n, n);
  const rand = mulberry32((seed ^ Math.imul(round, 0x9e3779b1)) | 0);
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export const alive = (s) => s.order.filter((u) => !(u in s.outAt));
// The next player still in after uid, round the table.
export function after(s, uid) {
  const i = s.order.indexOf(uid);
  for (let k = 1; k <= s.order.length; k++) {
    const u = s.order[(i + k) % s.order.length];
    if (!(u in s.outAt)) return u;
  }
  return uid;
}

function deal(s, lead) {
  const d = deck(s.seed, s.round);
  s.hands = {};
  alive(s).forEach((u, i) => { s.hands[u] = d.slice(i * HAND, (i + 1) * HAND).sort((a, b) => a - b); });
  s.trickNo = 1;
  s.played = []; // every card played so far this round (what anyone at the table has seen)
  s.trick = [];
  s.top = -1;
  s.prev = null;
  s.turn = lead;
}

export function start(seed, order) {
  const s = { seed, order, cukes: {}, outAt: {}, away: {}, round: 1, last: null, winner: null, moves: 0 };
  for (const u of order) s.cukes[u] = 0;
  deal(s, order[0]);
  return s;
}

export const lowest = (s, uid) => s.hands[uid]?.[0];
export const topCard = (s) => (s.top < 0 ? 0 : s.trick[s.top].card);
export const canPlay = (s, uid, card) => s.winner === null && s.turn === uid && s.hands[uid].includes(card)
  && (card >= topCard(s) || card === lowest(s, uid));

const legal = (s, m) => (m.kind === 'play' ? m.by === m.uid && canPlay(s, m.uid, m.card)
  : m.kind === 'auto' && s.winner === null && s.turn === m.uid && typeof m.by === 'string');

// The table after one more move (a new object; s is left as it was).
export function apply(s0, m) {
  const s = structuredClone(s0);
  const card = m.kind === 'auto' ? lowest(s, m.uid) : m.card;
  const hand = s.hands[m.uid];
  hand.splice(hand.indexOf(card), 1);
  s.trick.push({ uid: m.uid, card, auto: m.kind === 'auto' });
  s.played.push(card);
  if (card >= topCard(s)) s.top = s.trick.length - 1;
  s.away[m.uid] = m.kind === 'auto' && m.by !== m.uid;
  s.moves++;
  if (s.trick.length < alive(s).length) {
    s.turn = after(s, m.uid);
    return s;
  }
  const { uid: taker, card: best } = s.trick[s.top];
  if (s.trickNo < HAND) {
    s.prev = { plays: s.trick, taker };
    s.trick = [];
    s.top = -1;
    s.trickNo++;
    s.turn = taker;
    return s;
  }
  // The 7th trick: its taker gets cucumbers.
  const double = s.trick.some((p) => p.card === 1);
  const gain = cukesOf(best) * (double ? 2 : 1);
  const from = s.cukes[taker];
  s.cukes[taker] += gain;
  const out = s.cukes[taker] >= 5;
  if (out) s.outAt[taker] = s.round;
  const left = alive(s);
  const next = left.length > 1 ? (out ? after(s, taker) : taker) : null;
  s.last = { round: s.round, plays: s.trick, taker, card: best, double, gain, from, to: s.cukes[taker], out, next };
  if (left.length === 1) {
    s.winner = left[0];
    s.turn = null;
    return s;
  }
  s.round++;
  deal(s, next);
  return s;
}

// The game from all moves received so far, in any order. Moves whose parent has not arrived yet wait.
// Where moves compete for the same turn, only legal ones count, and the winner is the one with more
// played cards (kind 'play') among its descendants, then a played card over an auto one, then the
// smaller id. So a device that was cut off and filled the game with auto moves cannot undo what the
// players who were still together actually played. Returns { state, chain } (chain = moves used).
export function resolve(seed, order, moves) {
  const kids = new Map();
  for (const m of moves) {
    if (!kids.has(m.parent)) kids.set(m.parent, []);
    kids.get(m.parent).push(m);
  }
  const plays = new Map();
  const playsBelow = (id) => {
    if (plays.has(id)) return plays.get(id);
    let n = 0;
    for (const k of kids.get(id) ?? []) n += (k.kind === 'play') + playsBelow(k.id);
    plays.set(id, n);
    return n;
  };
  let state = start(seed, order);
  const chain = [];
  let tip = '';
  for (;;) {
    const options = (kids.get(tip) ?? []).filter((m) => legal(state, m));
    if (!options.length) break;
    options.sort((a, b) => playsBelow(b.id) - playsBelow(a.id)
      || (b.kind === 'play') - (a.kind === 'play') || (a.id < b.id ? -1 : 1));
    const m = options[0];
    state = apply(state, m);
    chain.push(m);
    tip = m.id;
  }
  return { state, chain, tip };
}
