// The mock-up's three colour cards under the stage, one per button column (RED / GREEN / BLUE):
// a tab with the column's job, a viewfinder with crosshair where that button's judgement pops,
// and a bottom row with a face and that column's number.
import { burst, el, shake } from './fx.js';

const COLOR = ['RED', 'GREEN', 'BLUE'];
const WORD_MS = 650;

// defs[i] = { tag, face (svg html), label, unit, off, cam (html inside the viewfinder) }
// opts.tall: cards fill the whole stage (fruit lanes). opts.parent: where to put them (default stage).
export function panels(stage, defs, { tall = false } = {}) {
  const box = el('div', 'panels' + (tall ? ' tall' : ''), '', stage);
  return defs.map((d, i) => {
    const p = el('div', `pn pn${i}${d.off ? ' off' : ''}`, `
      <b class="tab">${COLOR[i]} <small>[${d.tag}]</small></b>
      <div class="vf"><i class="cam">${d.cam ?? ''}</i><i class="xh"></i><i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i></div>
      <div class="info"><i class="face">${d.face ?? ''}</i><p><small>${d.label ?? 'SCORE'}:</small><span><b class="v">0</b><em>${d.unit ?? ''}</em></span><i class="x"></i></p></div>`, box);
    const vf = p.querySelector('.vf'), v = p.querySelector('.v'), x = p.querySelector('.x'), cam = p.querySelector('.cam');
    let lastV = null, lastX = null;
    return {
      el: p, vf, cam,
      // Judgement word inside this card's viewfinder (lower part, away from the crosshair centre).
      judge(kind, text, sub = '') {
        vf.querySelector('.pw')?.remove();
        const w = el('div', `pw ${kind.split(' ').map((k) => (k === 'big' ? 'big' : 'w-' + k)).join(' ')}`, '', vf);
        w.innerHTML = `<span data-t="${text}">${text}</span>${sub ? `<small data-t="${sub}">${sub}</small>` : ''}`;
        clearTimeout(p._w);
        p._w = setTimeout(() => w.remove(), kind.includes('big') ? 900 : WORD_MS);
        p.classList.remove('hit', 'flashw', 'oops'); void p.offsetWidth; p.classList.add('hit');
        // Juice: great hits flash the viewfinder white and burst; perfect ones also shake the scene.
        const top = /perfect|great|good/.test(kind), bad = /miss|fail|wrong|slip|late|early/.test(kind);
        if (top) burst(vf, 50, 46, getComputedStyle(p).getPropertyValue('--l') || '#ffe14a', /perfect|big/.test(kind) ? 12 : 8, /perfect|big/.test(kind));
        if (/perfect|great/.test(kind)) { p.classList.add('flashw'); if (/perfect/.test(kind)) shake(stage); }
        if (bad) p.classList.add('oops');
      },
      pulse() { p.classList.remove('hit'); void p.offsetWidth; p.classList.add('hit'); },
      set(value, times) {
        if (value !== lastV) { lastV = value; v.textContent = value; }
        const xs = times == null ? '' : typeof times === 'string' ? times : 'x' + times;
        if (xs !== lastX) { lastX = xs; x.textContent = xs; }
      },
      state(cls, on) { p.classList.toggle(cls, on); },
    };
  });
}
