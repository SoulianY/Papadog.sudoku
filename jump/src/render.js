// Canvas drawing. The world is W units wide and scaled to the canvas width; y grows upward.
// draw() returns whether the sky is dark at the moment. The sky darkens into space as the camera climbs, and stars fade in.
import { W, GAP, THICK, R, top, visible } from './engine.js';

const SPACE_AT = 150; // floor where the sky has fully turned into space
const STAR_TILE = 900;
const STARS = Array.from({ length: 70 }, (_, i) => {
  const h = (k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  return { x: h(1) * W, y: h(2) * STAR_TILE, r: 0.6 + h(3) * 1.4 };
});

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

let c = {};
export function readColors() {
  const css = getComputedStyle(document.documentElement);
  const v = (name) => css.getPropertyValue(name).trim();
  c = {
    skyLow: v('--sky-low'), skyMid: v('--sky-mid'), skyHigh: v('--sky-high'), star: v('--star'),
    starLow: Number(v('--star-low')), starHigh: Number(v('--star-high')),
    move: v('--p-move'), crumble: v('--p-crumble'), blink: v('--p-blink'), shift: v('--p-shift'), edge: v('--p-edge'),
  };
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => `rgb(${rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * t)).join()})`;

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
  const target = s.floor * GAP - viewH * 0.28;
  cam = cam === null ? target : cam + (target - cam) * Math.min(1, dt * 5);
  const sy = (y) => viewH - (y - cam);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
  const alt = Math.min(1, Math.max(0, cam / GAP / SPACE_AT));
  const sky = alt < 0.5 ? mix(c.skyLow, c.skyMid, alt * 2) : mix(c.skyMid, c.skyHigh, alt * 2 - 1);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, viewH);

  const starAlpha = c.starLow + (c.starHigh - c.starLow) * alt;
  if (starAlpha > 0) {
    ctx.fillStyle = c.star;
    ctx.globalAlpha = starAlpha;
    for (const st of STARS) {
      for (let y = (((st.y - cam * 0.35) % STAR_TILE) + STAR_TILE) % STAR_TILE; y < viewH; y += STAR_TILE) {
        ctx.beginPath(); ctx.arc(st.x, viewH - y, st.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  const night = luminance(sky) < 0.5; // dark sky: light helmet rim and light text over it
  for (const p of s.platforms) drawPlatform(ctx, p, s, sy);
  drawPlayer(ctx, s, sy, night ? '#ffffff' : '#1d2433');
  return night;
}

const luminance = (color) => {
  const [r, g, b] = color.match(/\d+/g).map(Number);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};

function drawPlatform(ctx, p, s, sy) {
  let y = top(p), x = p.x, alpha = 1;
  if (p.left !== null) {
    const t = s.t - p.left;
    y -= 900 * t * t;
    alpha = Math.max(0, 1 - t * 2.5);
  } else if (p.kind === 'crumble' && p.landed && s.player.mode === 'stand') {
    const q = (s.t - p.landedAt) / p.hold;
    x += Math.sin(s.t * 70) * 2.5 * q;
  }
  if (alpha <= 0) return;
  const hidden = !visible(p, s.t);
  const left = x - p.w / 2, ty = sy(y);
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.roundRect(left, ty, p.w, THICK, THICK / 2);
  if (hidden) {
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = c[p.kind];
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.fillStyle = c[p.kind];
    ctx.fill();
    ctx.strokeStyle = c.edge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    marks(ctx, p, left, ty);
  }
  ctx.globalAlpha = 1;
}

// Shapes on the tricky platforms so they read without relying on colour.
function marks(ctx, p, left, ty) {
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const mid = ty + THICK / 2;
  ctx.beginPath();
  if (p.kind === 'crumble') {
    for (const f of [0.33, 0.67]) {
      const cx = left + p.w * f;
      ctx.moveTo(cx - 1.5, ty); ctx.lineTo(cx + 2, ty + 4.5); ctx.lineTo(cx - 2, ty + 9); ctx.lineTo(cx + 1.5, ty + THICK);
    }
  } else if (p.kind === 'shift') {
    const cx = left + p.w / 2;
    ctx.moveTo(cx - 6, mid - 3.5); ctx.lineTo(cx - 9.5, mid); ctx.lineTo(cx - 6, mid + 3.5);
    ctx.moveTo(cx + 6, mid - 3.5); ctx.lineTo(cx + 9.5, mid); ctx.lineTo(cx + 6, mid + 3.5);
  } else if (p.kind === 'blink') {
    for (const f of [0.25, 0.5, 0.75]) { ctx.moveTo(left + p.w * f, mid); ctx.arc(left + p.w * f, mid, 1.4, 0, Math.PI * 2); }
  }
  ctx.stroke();
}

function drawPlayer(ctx, s, sy, rim) {
  const me = s.player;
  const since = s.t - (s.platforms.find((p) => p.n === s.floor)?.landedAt ?? -1);
  const squash = me.mode === 'stand' && since < 0.14 ? 1 - 0.18 * Math.sin((since / 0.14) * Math.PI) : 1;
  const cx = me.x, base = sy(me.y);
  ctx.save();
  ctx.translate(cx, base);
  ctx.scale(1 / squash ** 0.5, squash);
  ctx.translate(0, -R);
  // helmet glass
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fill();
  ctx.save();
  const sc = (R * 0.86) / 178;
  ctx.scale(sc, sc);
  ctx.translate(-256, -250);
  for (const [color, path] of DOG) { ctx.fillStyle = color; ctx.fill(path); }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, R - 4.5, -2.5, -1.7);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
