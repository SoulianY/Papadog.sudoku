// Records in localStorage 'brain-best': best score per minigame, best brain temperature (the friend
// ranking number), and today's temperature. Storage may be unavailable; the game still runs.
const KEY = 'brain-best';
export const STAR = 300; // a minigame's star lights up at this best score

export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && typeof d === 'object') return { games: d.games ?? {}, temp: d.temp ?? 0, today: d.today ?? { date: '', temp: 0 } };
  } catch {}
  return { games: {}, temp: 0, today: { date: '', temp: 0 } };
}
const save = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
const day = () => new Date().toLocaleDateString('sv'); // YYYY-MM-DD, local

export function saveGame(id, score) {
  const d = load();
  const best = Math.max(d.games[id] ?? 0, score);
  d.games[id] = best;
  save(d);
  return best;
}

// The daily test's total score → brain temperature: 35.0°C at zero, +1°C per 500 points, up to 42.0°C.
export const temperature = (total) => Math.round(Math.min(42, 35 + total / 500) * 10) / 10;

export function saveTest(temp) {
  const d = load();
  d.temp = Math.max(d.temp, temp);
  d.today = { date: day(), temp: d.today.date === day() ? Math.max(d.today.temp, temp) : temp };
  save(d);
  return d;
}
export const today = (d = load()) => (d.today.date === day() ? d.today.temp : 0);
