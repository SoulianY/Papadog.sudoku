// The same button pressed again within 40 ms is a bounce, not a press (GDD §4.1).
export const BOUNCE = 0.04;

export function bounceFilter() {
  const last = [-1, -1, -1];
  return (b, t) => {
    if (t - last[b] < BOUNCE) return false;
    last[b] = t;
    return true;
  };
}
