// Synthesised effects (Web Audio, no files) and haptics (GDD §5.5, §5.6).
// The AudioContext is made/resumed on a click or pointerup: a touch pointerdown is not a user activation.
let ac = null;

// Sound on/off (top bar speaker button), kept in localStorage `party-sound` (on unless it says 'off';
// blocked storage just means the choice is not kept).
let on = true;
try { on = localStorage.getItem('party-sound') !== 'off'; } catch {}
export const soundOn = () => on;
export function toggleSound() {
  on = !on;
  try { localStorage.setItem('party-sound', on ? 'on' : 'off'); } catch {}
  return on;
}

export function unlock() {
  try {
    ac ??= new AudioContext();
    if (ac.state !== 'running') ac.resume();
  } catch {}
}

function osc(type, f0, f1, ms, vol = 0.08, delay = 0) {
  if (!on || !ac || ac.state !== 'running') return;
  const t = ac.currentTime + delay / 1000;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + ms / 1000);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + ms / 1000);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + ms / 1000 + 0.02);
}

function noise(ms, vol = 0.12, hp = 800, delay = 0) {
  if (!on || !ac || ac.state !== 'running') return;
  const t = ac.currentTime + delay / 1000;
  const n = Math.floor(ac.sampleRate * ms / 1000);
  const buf = ac.createBuffer(1, n, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf;
  f.type = 'highpass';
  f.frequency.value = hp;
  g.gain.value = vol;
  s.connect(f).connect(g).connect(ac.destination);
  s.start(t);
}

const FX = {
  tap: () => osc('square', 660, 660, 45, 0.035),
  thud: () => { osc('sine', 150, 70, 90, 0.16); noise(40, 0.05, 200); },
  perfect: () => { osc('square', 1046, 1046, 70, 0.05); osc('square', 1568, 1568, 120, 0.05, 60); },
  good: () => osc('square', 880, 880, 90, 0.05),
  miss: () => osc('sawtooth', 220, 110, 200, 0.05),
  clap: () => noise(70, 0.22, 1200),
  pop: () => { osc('sine', 500, 1400, 80, 0.12); noise(30, 0.08, 3000); },
  bee: () => osc('sawtooth', 180, 220, 260, 0.05),
  shutter: () => { noise(30, 0.25, 2000); noise(40, 0.2, 1500, 70); },
  boo: () => { osc('sawtooth', 200, 140, 380, 0.06); osc('sawtooth', 150, 110, 380, 0.05); },
  climb: () => osc('triangle', 520, 700, 60, 0.06),
  slip: () => { osc('sawtooth', 400, 120, 180, 0.06); noise(120, 0.06, 400); },
  bell: () => { osc('sine', 1318, 1318, 600, 0.12); osc('sine', 1976, 1976, 500, 0.06, 20); },
  right: () => { osc('square', 784, 784, 60, 0.05); osc('square', 1175, 1175, 90, 0.05, 55); },
  wrong: () => osc('square', 196, 160, 260, 0.06),
  tick: () => osc('square', 1500, 1500, 25, 0.04),
  go: () => osc('square', 1318, 1318, 120, 0.05),
  ready: () => osc('square', 660, 660, 90, 0.05),
  clear: () => [523, 659, 784, 1046].forEach((f, i) => osc('square', f, f, 120, 0.05, i * 90)),
  fail: () => [392, 330, 262].forEach((f, i) => osc('triangle', f, f * 0.97, 200, 0.08, i * 150)),
  bonus: () => [784, 988, 1175, 1568].forEach((f, i) => osc('square', f, f, 90, 0.045, i * 60)),
  heart: () => osc('sawtooth', 300, 90, 420, 0.08),
};

export function play(name, arg) {
  if (name === 'dig') {
    const f = 300 + Math.min(14, arg ?? 0) * 55;
    osc('triangle', f, f * 1.4, 70, 0.07);
    return noise(50, 0.07, 600);
  }
  FX[name]?.();
}

// Android only (iPhone Safari has no Vibration API). No vibration before the first [시작] tap.
let lastBuzz = 0, buzzOn = false;
export const allowBuzz = () => { buzzOn = true; };
export function buzz(ms) {
  if (!buzzOn || !navigator.vibrate) return;
  const now = performance.now();
  if (now - lastBuzz < 30) return;
  lastBuzz = now;
  navigator.vibrate(ms);
}
