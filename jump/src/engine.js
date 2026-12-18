// Rules of 우주 점프. Platforms are stacked GAP apart. The one you stand on stays still; every one above
// slides sideways and bounces off the walls. A tap jumps straight up: land on the next platform (it must
// be under you, and visible if it blinks) or fall and the game ends. One platform climbed is one floor.
export const W = 360; // world width in units; the renderer scales it to the screen
export const GAP = 110; // height between floors
export const THICK = 14; // platform thickness
export const R = 20; // player radius
export const G = 2600; // gravity, units/s²
export const V0 = Math.sqrt(2 * G * (GAP + 30)); // jump speed: the arc tops out 30 above the next platform
export const BLINK_ON = 1.2; // seconds a blinking platform is there…
export const BLINK_OFF = 0.8; // …and gone
const AHEAD = 8; // platforms kept above the one you stand on
const FALL_LIMIT = 500; // falling this far below your floor ends the game
const WALL = 6;
const FOOT = R * 0.4; // how far past a platform's edge the player may land

const ramp = (n, from, to, max) => Math.min(max, Math.max(0, ((n - from) / (to - from)) * max));

// Platform n gets faster and narrower, and the tricky kinds turn up more often, the higher it is.
export function difficulty(n) {
  return {
    speed: Math.min(300, 70 + 4 * n),
    width: Math.max(56, 140 - 1.2 * n),
    crumble: ramp(n, 10, 60, 0.25), // breaks soon after you land on it
    blink: ramp(n, 25, 75, 0.2), // comes and goes while you wait
    shift: ramp(n, 40, 90, 0.2), // speeds up and slows down
    hold: Math.max(0.9, 2 - 0.012 * n), // seconds before a crumbling platform breaks
  };
}

function makePlatform(n, rng) {
  if (n === 0) return { n, x: W / 2, w: 160, kind: 'move', v: 0, phase: 0, hold: 0, landed: true, landedAt: 0, left: null };
  const d = difficulty(n);
  const r = rng();
  const kind = r < d.crumble ? 'crumble' : r < d.crumble + d.blink ? 'blink' : r < d.crumble + d.blink + d.shift ? 'shift' : 'move';
  const lo = d.width / 2 + WALL;
  return {
    n,
    x: lo + rng() * (W - 2 * lo),
    w: d.width,
    kind,
    v: (rng() < 0.5 ? -1 : 1) * d.speed * (0.85 + 0.3 * rng()),
    phase: rng() * 10,
    hold: d.hold,
    landed: false,
    landedAt: 0,
    left: null, // time the player jumped off it (it drops away)
  };
}

export function newGame(rng = Math.random) {
  const s = { t: 0, floor: 0, over: false, rng, platforms: [], player: { x: W / 2, y: 0, vy: 0, mode: 'stand' } };
  for (let n = 0; n <= AHEAD; n++) s.platforms.push(makePlatform(n, rng));
  return s;
}

export const platformAt = (s, n) => s.platforms.find((p) => p.n === n);
export const top = (p) => p.n * GAP;
export const visible = (p, t) => p.kind !== 'blink' || p.landed || (t + p.phase) % (BLINK_ON + BLINK_OFF) < BLINK_ON;
export const under = (p, x) => Math.abs(x - p.x) <= p.w / 2 + FOOT;

export function jump(s) {
  if (s.over || s.player.mode !== 'stand') return false;
  s.player.mode = 'jump';
  s.player.vy = V0;
  platformAt(s, s.floor).left = s.t;
  return true;
}

function slide(p, dt, t) {
  const m = p.kind === 'shift' ? 1 + 0.7 * Math.sin(t * 2.6 + p.phase) : 1;
  p.x += p.v * m * dt;
  const lo = p.w / 2 + WALL, hi = W - lo;
  if (p.x < lo) { p.x = 2 * lo - p.x; p.v = Math.abs(p.v); }
  if (p.x > hi) { p.x = 2 * hi - p.x; p.v = -Math.abs(p.v); }
}

function land(s, p) {
  const me = s.player;
  me.mode = 'stand';
  me.vy = 0;
  me.y = top(p);
  me.x = Math.min(p.x + p.w / 2, Math.max(p.x - p.w / 2, me.x)); // feet on the platform
  p.landed = true;
  p.landedAt = s.t;
  s.floor = p.n;
  s.platforms = s.platforms.filter((q) => q.n >= s.floor - 1);
  s.platforms.push(makePlatform(s.floor + AHEAD, s.rng));
}

// Advance dt seconds (keep dt small, ≤ 0.05).
export function update(s, dt) {
  if (s.over) return;
  s.t += dt;
  for (const p of s.platforms) if (!p.landed) slide(p, dt, s.t);

  const me = s.player;
  const here = platformAt(s, s.floor);
  if (me.mode === 'stand') {
    if (here.kind === 'crumble' && s.t - here.landedAt >= here.hold) {
      here.left = s.t;
      me.mode = 'fall';
    }
    return;
  }
  const before = me.y;
  me.vy -= G * dt;
  me.y += me.vy * dt;
  const next = platformAt(s, s.floor + 1);
  if (me.mode === 'jump' && me.vy < 0 && before >= top(next) && me.y <= top(next)) {
    if (under(next, me.x) && visible(next, s.t)) land(s, next);
    else me.mode = 'fall';
  }
  if (me.mode === 'fall' && me.y < s.floor * GAP - FALL_LIMIT) s.over = true;
}
