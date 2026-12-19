// [P4] 가위바위보 명령: the order says win / draw / lose against the raccoon's hand.
// Right → +1, wrong (or another button within 80 ms) → −1, time out → nothing (GDD §4.5).
import { PAIR, at, core } from './common.js';
import { pick } from '../rand.js';

export const T = 15;
const LIMIT = [1.6, 1.4, 1.2, 1.05, 0.9];
const ORDERS = [['win'], ['win', 'draw'], ['win', 'draw', 'lose'], ['win', 'draw', 'lose'], ['win', 'draw', 'lose']];
const GOAL = [7, 8, 9, 9, 10];
export const RIGHT_GAP = 0.25;
export const WRONG_GAP = 0.6;

// Hands = buttons: 0 scissors (red), 1 rock (green), 2 paper (blue). Rock beats scissors, paper rock, scissors paper.
export const answer = (order, hand) => (order === 'win' ? (hand + 1) % 3 : order === 'lose' ? (hand + 2) % 3 : hand);

export function make(level, r) {
  const qs = [];
  while (qs.length < 60) {
    const order = pick(r, at(ORDERS, level)), hand = Math.floor(r() * 3), ans = answer(order, hand);
    const a = qs[qs.length - 1], b = qs[qs.length - 2];
    if (a && a.order === order && a.hand === hand) continue;
    if (a && b && a.ans === ans && b.ans === ans) continue;
    qs.push({ order, hand, ans });
  }
  const goal = at(GOAL, level);
  return { T, level, limit: at(LIMIT, level), qs, goal, per: Math.round(600 / goal) };
}

export function create(p) {
  const g = core({ p, qi: 0, qStart: 0, phase: 'ask', until: 0, pending: null, count: 0, last: null });
  const judge = (b, t, multi) => {
    const q = p.qs[g.qi];
    const ok = !multi && b === q.ans;
    g.count = ok ? g.count + 1 : Math.max(0, g.count - 1);
    g.last = { qi: g.qi, b, ok };
    g.phase = 'gap';
    g.until = t + (ok ? RIGHT_GAP : WRONG_GAP);
    g.emit(ok ? 'right' : 'wrong', { b, t, qi: g.qi });
  };
  g.press = (b, t) => {
    if (g.phase !== 'ask') return;
    if (g.pending) {
      if (b === g.pending.b) return;
      if (t - g.pending.t <= PAIR) {
        g.pending = null;
        judge(b, t, true);
      }
      return;
    }
    if (t > T || t > g.qStart + p.limit) return;
    g.pending = { b, t };
  };
  g.advance = (now) => {
    for (let guard = 0; guard < 8; guard++) {
      if (g.pending && now > g.pending.t + PAIR) {
        const pd = g.pending;
        g.pending = null;
        judge(pd.b, pd.t + PAIR, false);
      } else if (g.phase === 'ask' && !g.pending && now > g.qStart + p.limit) {
        g.last = { qi: g.qi, b: null, ok: false, timeout: true };
        g.phase = 'gap';
        g.until = g.qStart + p.limit + WRONG_GAP;
        g.emit('timeout', { t: g.qStart + p.limit, qi: g.qi });
      } else if (g.phase === 'gap' && now >= g.until && g.until < T) {
        g.qi++;
        g.qStart = g.until;
        g.phase = 'ask';
        g.last = null;
      } else break;
    }
  };
  g.over = (t) => t >= T && !g.pending;
  g.result = () => ({ score: g.count * p.per, pass: g.count >= p.goal, count: g.count, goal: p.goal });
  return g;
}
