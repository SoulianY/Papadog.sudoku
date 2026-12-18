// Canvas drawing. The world is W units wide and scaled to the canvas width; y grows upward.
// Planets are round with a shaded side and craters; the tricky kinds have their own look
// (cracks, three dots and a dashed ghost when gone, a ring). The sky changes from low to high as the camera climbs.
import { W, GAP, R, top, visible } from './engine.js';

const SPACE_AT = 150; // floor where the sky reaches its high colours
const STAR_TILE = 1200;
const hash = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const STARS = Array.from({ length: 80 }, (_, i) => ({ x: hash(i, 1) * W, y: hash(i, 2) * STAR_TILE, r: 0.5 + hash(i, 3) * 1.4 }));

// 그림책 look: a dusk sky turning into deep space, bold outlines, cheerful planets.
const SKY = { low: ['#3d2f8f', '#f29bb3'], high: ['#0b0a24', '#2a1f63'] }; // [top, bottom] near the ground and in space
const STAR = '#fff7d6';
const OUTLINE = '#1b1540';
const PLANETS = ['#ffb547', '#4cc3ff', '#7ee081', '#ff7eb6', '#a98bff'];
const CRUMBLE = '#a3836b', BLINK = '#b9a6ff', RING = '#ffd166';
const FAR = { color: '#ffd166', ring: '#ff8fab' };

// The 파파독 face from the app icon (512×512), drawn inside a helmet.
const DOG = [
  ['#7a4a2b', 'M150 150 C 96 150, 78 240, 100 300 C 112 334, 150 330, 164 300 L 190 190 Z'],
  ['#7a4a2b', 'M362 150 C 416 150, 434 240, 412 300 C 400 334, 362 330, 348 300 L 322 190 Z'],
  ['#d9a066', 'M138 250 a118 112 0 1 0 236 0 a118 112 0 1 0 -236 0'],
  ['#b97a45', 'M262 222 a38 34 0 1 0 76 0 a38 34 0 1 0 -76 0'],
  ['#fbecd6', 'M186 300 a70 52 0 1 0 140 0 a70 52 0 1 0 -140 0'],
  ['#1d2433', 'M199 226 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0 M287 226 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0'],
  ['#1d2433', 'M234 280 a22 15 0 1 0 44 0 a22 15 0 1 0 -44 0'],
].map(([color, d]) => [color, new Path2D(d)]);

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mixRgb = (a, b, t) => rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * t));
const css = (c) => `rgb(${c.join()})`;
const shadeOf = (hex, k) => css(rgb(hex).map((x) => Math.round(x * (1 - k))));

let cam = null;
export const resetCamera = () => { cam = null; };

export function draw(canvas, s, dt) {
  const dpr = devicePixelRatio || 1;
  const cssW = canvas.clientWidth, cssH = canvas.clientHeight;
  if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }
  const k = cssW / W;
  const viewH = cssH / k;
  const target = s.floor * GAP - viewH * 0.3;
  cam = cam === null ? target : cam + (target - cam) * Math.min(1, dt * 5);
  const sy = (y) => viewH - (y - cam);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
  const alt = Math.min(1, Math.max(0, cam / GAP / SPACE_AT));
  const skyTop = mixRgb(SKY.low[0], SKY.high[0], alt);
  const sky = ctx.createLinearGradient(0, 0, 0, viewH);
  sky.addColorStop(0, css(skyTop));
  sky.addColorStop(1, css(mixRgb(SKY.low[1], SKY.high[1], alt)));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, viewH);

  drawStars(ctx, viewH, 0.5 + 0.5 * alt);
  drawFar(ctx, viewH);

  for (const p of s.platforms) drawPlanet(ctx, p, s, sy);
  drawPlayer(ctx, s, sy);
}

function drawStars(ctx, viewH, alpha) {
  ctx.fillStyle = STAR;
  ctx.globalAlpha = alpha;
  for (const st of STARS) {
    for (let y = (((st.y - cam * 0.3) % STAR_TILE) + STAR_TILE) % STAR_TILE; y < viewH; y += STAR_TILE) {
      ctx.beginPath(); ctx.arc(st.x, viewH - y, st.r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

// One large planet far away, drifting by slowly.
function drawFar(ctx, viewH) {
  const span = 2600;
  const y = viewH - ((((900 - cam * 0.12) % span) + span) % span) + 300;
  const x = W * 0.8, r = 70;
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = FAR.color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = FAR.ring;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(x, y, r * 1.6, r * 0.35, -0.35, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, p, s, sy) {
  const r = p.w / 2;
  let cx = p.x, cy = sy(top(p) - r), alpha = 1;
  if (p.left !== null) {
    const t = s.t - p.left;
    cy += 900 * t * t;
    alpha = Math.max(0, 1 - t * 2.5);
  } else if (p.kind === 'crumble' && p.landed && s.player.mode === 'stand') {
    cx += Math.sin(s.t * 70) * 2.5 * ((s.t - p.landedAt) / p.hold);
  }
  if (alpha <= 0) return;
  const color = p.kind === 'crumble' ? CRUMBLE : p.kind === 'blink' ? BLINK : PLANETS[p.n % PLANETS.length];
  ctx.globalAlpha = alpha;

  if (!visible(p, s.t)) {
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    return;
  }
  if (p.kind === 'shift') ring(ctx, cx, cy, r, Math.PI, 2 * Math.PI); // back half

  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = shadeOf(color, 0.28); // shadow side, bottom right
  ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx - r * 0.2, cy - r * 0.2, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(cx - r * 0.42, cy - r * 0.45, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = shadeOf(color, 0.14);
  for (let i = 0; i < 3; i++) {
    const a = hash(p.n, i + 4) * Math.PI * 2, d = hash(p.n, i + 7) * r * 0.55, cr = r * (0.1 + hash(p.n, i + 9) * 0.1);
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d + r * 0.15, cr, 0, Math.PI * 2); ctx.fill();
  }
  if (p.kind === 'crumble') {
    ctx.strokeStyle = 'rgba(40,20,10,0.75)';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.1, cy - r); ctx.lineTo(cx + r * 0.12, cy - r * 0.45); ctx.lineTo(cx - r * 0.15, cy - r * 0.05);
    ctx.lineTo(cx + r * 0.2, cy + r * 0.4); ctx.lineTo(cx, cy + r);
    ctx.moveTo(cx + r * 0.12, cy - r * 0.45); ctx.lineTo(cx + r * 0.6, cy - r * 0.6);
    ctx.moveTo(cx - r * 0.15, cy - r * 0.05); ctx.lineTo(cx - r * 0.65, cy + r * 0.15);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  if (p.kind === 'blink') {
    ctx.fillStyle = '#ffffff';
    for (const f of [-0.4, 0, 0.4]) { ctx.beginPath(); ctx.arc(cx + r * f, cy + r * 0.05, Math.max(1.6, r * 0.07), 0, Math.PI * 2); ctx.fill(); }
  }
  if (p.kind === 'shift') ring(ctx, cx, cy, r, 0, Math.PI); // front half
  ctx.globalAlpha = 1;
}

function ring(ctx, cx, cy, r, from, to) {
  ctx.strokeStyle = RING;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.1, r * 1.35, r * 0.3, -0.18, from, to); ctx.stroke();
}

function drawPlayer(ctx, s, sy) {
  const me = s.player;
  const here = s.platforms.find((p) => p.n === s.floor);
  const since = s.t - (here?.landedAt ?? -1);
  const squash = me.mode === 'stand' && since < 0.14 ? 1 - 0.18 * Math.sin((since / 0.14) * Math.PI) : 1;
  // Stand upright on the curve: lean out as far as the surface slopes.
  const lean = me.mode === 'stand' && here ? Math.asin(Math.max(-1, Math.min(1, (me.x - here.x) / (here.w / 2)))) : 0;
  ctx.save();
  ctx.translate(me.x, sy(me.y));
  ctx.rotate(lean);
  ctx.scale(1 / squash ** 0.5, squash);
  ctx.translate(0, -R);
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fill();
  ctx.save();
  const sc = (R * 0.86) / 178;
  ctx.scale(sc, sc);
  ctx.translate(-256, -250);
  for (const [color, path] of DOG) { ctx.fillStyle = color; ctx.fill(path); }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, R - 4.5, -2.5, -1.7);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}
