// The game from all moves received so far, in any order — the same on every device, so there is no
// host. A move is { id, parent, kind: 'play' | 'auto', uid, by, ... }: `parent` is the id of the move
// before it ('' for the first), `uid` the player whose turn it is, `by` the device that sent it
// ('play' is the player's own move, by == uid; 'auto' is a move made because time ran out).
// Moves whose parent has not arrived yet wait. Where moves compete for the same turn, only legal ones
// count, and the winner is the one with more played moves (kind 'play') among its descendants, then a
// played move over an auto one, then the smaller id. So a device that was cut off and filled the game
// with auto moves cannot undo what the players who were still together actually played.
// legal(state, move) and apply(state, move) come from the game. Returns { state, chain, tip }.
export function resolve(state, moves, { legal, apply }) {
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
