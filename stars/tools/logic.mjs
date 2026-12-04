// Human-style solving, for grading. The board state is the set of cells that may still hold a star.
// Plain deductions (each round applies all of them):
// - a row, column or region with one open cell gets its star; a star rules out its row, column,
//   region and the 8 cells around it
// - a region whose open cells all lie in one row (column) rules out the rest of that row (column);
//   a row (column) whose open cells all lie in one region rules out the rest of that region
// Further deductions, used only when plain ones stall:
// - k regions confined to k rows (columns) rule out everything else in those rows (columns), and
//   k rows (columns) confined to k regions rule out the rest of those regions (k ≥ 2)
// - a cell whose star would empty some row, column or region at once is ruled out
// grade() returns { rounds, further }: rounds of plain deduction used, and how many times a further
// deduction was needed. Null when even those get stuck.
import { neighbours, rowOf, colOf } from '../src/rules.js';

function units(size, regions) {
  const out = [];
  for (let i = 0; i < size; i++) {
    out.push({ kind: 'row', i, cells: Array.from({ length: size }, (_, c) => i * size + c) });
    out.push({ kind: 'col', i, cells: Array.from({ length: size }, (_, r) => r * size + i) });
  }
  for (let g = 0; g < size; g++) out.push({ kind: 'reg', i: g, cells: [...regions].flatMap((x, cell) => (Number(x) === g ? [cell] : [])) });
  return out;
}

const subsets = (n, k, from = 0, acc = [], out = []) => {
  if (acc.length === k) { out.push(acc.slice()); return out; }
  for (let i = from; i < n; i++) { acc.push(i); subsets(n, k, i + 1, acc, out); acc.pop(); }
  return out;
};

export function grade({ size, regions }) {
  const reg = (cell) => Number(regions[cell]);
  const open = new Uint8Array(size * size).fill(1);
  const star = new Uint8Array(size * size);
  const all = units(size, regions);
  const done = (u) => u.cells.some((x) => star[x]);
  const openIn = (u) => u.cells.filter((x) => open[x]);

  const place = (cell) => {
    star[cell] = 1;
    open[cell] = 0;
    const r = rowOf(cell, size), c = colOf(cell, size), g = reg(cell);
    for (let x = 0; x < size * size; x++) {
      if (rowOf(x, size) === r || colOf(x, size) === c || reg(x) === g) open[x] = 0;
    }
    for (const x of neighbours(cell, size)) open[x] = 0;
  };
  const rule = (cells) => { let n = 0; for (const x of cells) if (open[x]) { open[x] = 0; n++; } return n; };

  function plain() {
    let changed = false;
    for (const u of all) {
      if (done(u)) continue;
      const o = openIn(u);
      if (o.length === 1) { place(o[0]); changed = true; }
    }
    for (const u of all) {
      if (done(u)) continue;
      const o = openIn(u);
      if (!o.length) continue;
      if (u.kind === 'reg') {
        const rs = new Set(o.map((x) => rowOf(x, size))), cs = new Set(o.map((x) => colOf(x, size)));
        if (rs.size === 1) changed = rule(all.find((v) => v.kind === 'row' && v.i === o[0] / size >> 0).cells.filter((x) => reg(x) !== u.i)) > 0 || changed;
        if (cs.size === 1) changed = rule(all.find((v) => v.kind === 'col' && v.i === colOf(o[0], size)).cells.filter((x) => reg(x) !== u.i)) > 0 || changed;
      } else {
        const gs = new Set(o.map(reg));
        if (gs.size === 1) {
          const g = reg(o[0]);
          const mine = (x) => (u.kind === 'row' ? rowOf(x, size) : colOf(x, size)) === u.i;
          changed = rule(all.find((v) => v.kind === 'reg' && v.i === g).cells.filter((x) => !mine(x))) > 0 || changed;
        }
      }
    }
    return changed;
  }

  function further() {
    // k regions inside k lines, and k lines inside k regions
    for (let k = 2; k < size - 1; k++) {
      for (const kind of ['row', 'col']) {
        const lineOf = (x) => (kind === 'row' ? rowOf(x, size) : colOf(x, size));
        for (const lines of subsets(size, k)) {
          const set = new Set(lines);
          const inside = all.filter((u) => u.kind === 'reg' && !done(u) && openIn(u).length && openIn(u).every((x) => set.has(lineOf(x))));
          if (inside.length === k) {
            const keep = new Set(inside.map((u) => u.i));
            if (rule(all.filter((u) => u.kind === kind && set.has(u.i)).flatMap((u) => u.cells).filter((x) => !keep.has(reg(x))))) return true;
          }
          const lineUnits = all.filter((u) => u.kind === kind && set.has(u.i));
          if (lineUnits.some(done)) continue;
          const gs = new Set(lineUnits.flatMap(openIn).map(reg));
          if (gs.size === k && rule([...gs].flatMap((g) => all.find((u) => u.kind === 'reg' && u.i === g).cells).filter((x) => !set.has(lineOf(x))))) return true;
        }
      }
    }
    // a star here would leave some unit with no open cell
    for (let cell = 0; cell < size * size; cell++) {
      if (!open[cell]) continue;
      const gone = new Set([cell, ...neighbours(cell, size)]);
      for (let x = 0; x < size * size; x++) {
        if (rowOf(x, size) === rowOf(cell, size) || colOf(x, size) === colOf(cell, size) || reg(x) === reg(cell)) gone.add(x);
      }
      const wipes = all.some((u) => {
        if (done(u) || u.cells.includes(cell)) return false;
        return openIn(u).every((x) => gone.has(x));
      });
      if (wipes) { open[cell] = 0; return true; }
    }
    return false;
  }

  let rounds = 0, furtherUsed = 0;
  for (let guard = 0; guard < 500; guard++) {
    if (star.reduce((a, b) => a + b, 0) === size) return { rounds, further: furtherUsed };
    if (all.some((u) => !done(u) && !openIn(u).length)) return null;
    if (plain()) { rounds++; continue; }
    if (further()) { furtherUsed++; continue; }
    return null;
  }
  return null;
}
