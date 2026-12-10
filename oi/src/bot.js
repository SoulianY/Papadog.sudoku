// The computer players of 혼자 연습하기. A computer knows only what a player at the table knows: its
// own hand, the cards played so far this round, and how many cards each player holds. For each card
// it may play, it plays the rest of the round out many times, the unseen cards dealt to the others at
// random, and picks the card that brings it the fewest cucumbers on average (Monte Carlo).
// In those play-outs everyone follows a simple sound policy: in tricks 1–5 play your highest card
// that may be played (getting rid of high cards, and when leading, making the others throw away
// their low ones), in trick 6 play the higher card you may and keep the lower for the last trick.
import { cukesOf, HAND, alive, after, canPlay } from './engine.js';

const RUNS = 160;

function policy(hand, top, trickNo) {
  const ok = hand.filter((c) => c >= top);
  if (!ok.length) return hand[0];
  return ok.at(-1); // with 2 cards left this keeps the lower one for the last trick
}

// Cucumbers uid gets at the end of this round if it plays `card` now (one random play-out).
function playOut(s, uid, card, rand) {
  const seats = alive(s);
  // Deal the unseen cards to the others.
  const unseen = [];
  for (let n = 1; n <= 15; n++) unseen.push(n, n, n, n);
  for (const c of [...s.hands[uid], ...s.played]) unseen.splice(unseen.indexOf(c), 1);
  for (let i = unseen.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [unseen[i], unseen[j]] = [unseen[j], unseen[i]];
  }
  const hands = {};
  for (const u of seats) {
    hands[u] = u === uid ? [...s.hands[u]] : unseen.splice(0, s.hands[u].length).sort((a, b) => a - b);
  }
  let trick = s.trick.map((p) => ({ uid: p.uid, card: p.card }));
  let top = s.top;
  let trickNo = s.trickNo;
  let turn = uid;
  let first = true;
  for (;;) {
    const hand = hands[turn];
    const best = top < 0 ? 0 : trick[top].card;
    const c = first ? card : policy(hand, best, trickNo);
    first = false;
    hand.splice(hand.indexOf(c), 1);
    trick.push({ uid: turn, card: c });
    if (c >= best) top = trick.length - 1;
    if (trick.length < seats.length) { turn = after(s, turn); continue; }
    const taker = trick[top].uid;
    if (trickNo === HAND) {
      if (taker !== uid) return 0;
      return cukesOf(trick[top].card) * (trick.some((p) => p.card === 1) ? 2 : 1);
    }
    trick = [];
    top = -1;
    trickNo++;
    turn = taker;
  }
}

// The card the computer `uid` plays now.
export function choose(s, uid, rand = Math.random) {
  const options = [...new Set(s.hands[uid].filter((c) => canPlay(s, uid, c)))];
  if (options.length === 1) return options[0];
  let best = options[0];
  let bestCost = Infinity;
  for (const c of options) {
    let cost = 0;
    for (let i = 0; i < RUNS; i++) cost += playOut(s, uid, c, rand);
    // A small nudge to keep low cards when it makes no difference.
    cost += c / 1000;
    if (cost < bestCost) { best = c; bestCost = cost; }
  }
  return best;
}

