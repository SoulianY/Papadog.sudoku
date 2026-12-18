// Isometric blocks from a height map (rows of column heights). Used by the block-counting and
// top-view games. x runs down-right, y runs down-left, z up.
export const rotate = (m) => m[0].map((_, x) => m.map((row) => row[x]).reverse()); // 90° clockwise
export const count = (m) => m.flat().reduce((a, b) => a + b, 0);

const proj = (x, y, z, s) => [(x - y) * s * 0.87, (x + y) * s * 0.5 - z * s];

export function blocks(m, { size = 30, colors = ['#ff9a7a', '#ec4a32', '#a92c1a'] } = {}) {
  const n = m.length, w = m[0].length;
  const cubes = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < w; x++) for (let z = 0; z < m[y][x]; z++) cubes.push([x, y, z]);
  cubes.sort((a, b) => a[0] + a[1] - b[0] - b[1] || a[2] - b[2]);
  const s = size, h = s * 0.87;
  const poly = (pts, fill) => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${fill}" stroke="#1d1020" stroke-width="2" stroke-linejoin="round"/>`;
  // A floor plate under the whole grid, so the model stands on something.
  let floor = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < w; x++) {
    const [cx, cy] = proj(x, y, 0, s);
    floor += poly([[cx, cy], [cx + h, cy + s / 2], [cx, cy + s], [cx - h, cy + s / 2]], 'rgba(0,0,0,0.3)');
  }
  const out = floor + cubes.map(([x, y, z]) => {
    const [cx, cy] = proj(x, y, z + 1, s); // top-face corner nearest the viewer's top
    const top = [[cx, cy], [cx + h, cy + s / 2], [cx, cy + s], [cx - h, cy + s / 2]];
    const left = [[cx - h, cy + s / 2], [cx, cy + s], [cx, cy + 2 * s], [cx - h, cy + 1.5 * s]];
    const right = [[cx + h, cy + s / 2], [cx, cy + s], [cx, cy + 2 * s], [cx + h, cy + 1.5 * s]];
    return poly(top, colors[0]) + poly(left, colors[1]) + poly(right, colors[2]);
  }).join('');
  const maxZ = Math.max(1, ...m.flat());
  const minX = -n * h - 4, maxX = w * h + 4, minY = -maxZ * s - 4, maxY = (n + w) * s / 2 + s + 4;
  return `<svg class="iso" viewBox="${minX} ${minY} ${maxX - minX} ${maxY - minY}" width="100%" height="100%">${out}</svg>`;
}

// Seen from above: the ground tiles that have at least one block, drawn in the same diamond layout.
export function topView(m, { size = 14, fill = '#ffd23f' } = {}) {
  const n = m.length, w = m[0].length, s = size, h = s * 0.87;
  let out = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < w; x++) {
    const [cx, cy] = proj(x, y, 0, s);
    const pts = [[cx, cy], [cx + h, cy + s / 2], [cx, cy + s], [cx - h, cy + s / 2]].map((p) => p.join(',')).join(' ');
    out += `<polygon points="${pts}" fill="${m[y][x] ? fill : '#3a4370'}" stroke="${m[y][x] ? '#a07a00' : '#232947'}" stroke-width="1.5"/>`;
  }
  return `<svg class="iso" viewBox="${-n * h - 3} -3 ${(n + w) * h + 6} ${(n + w) * s / 2 + 6}" width="100%" height="100%">${out}</svg>`;
}
