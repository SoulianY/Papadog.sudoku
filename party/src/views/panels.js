// The mock-up's three colour cards under the stage, one per button column (RED / GREEN / BLUE):
// a tab with the column's job, a viewfinder with crosshair where that button's judgement pops,
// and a bottom row with a face and that column's number.
import { EASE, burst, el, flash, flashOnce, shake } from './fx.js';

const COLOR = ['RED', 'GREEN', 'BLUE'];
const WORD_MS = 650;
const LIGHT = ['#ff8a8a', '#9dff8a', '#9cc8ff'];

// defs[i] = { tag, face (svg html), label, unit, off, cam (html inside the viewfinder) }
// opts.tall: cards fill the whole stage (fruit lanes). opts.parent: where to put them (default stage).
// opts.fxY: keep the white flash and the burst below this line (% of the viewfinder) and aim them down,
// so they never cover what is still falling toward it (fruit lanes, GDD §8.3).
export function panels(stage, defs, { tall = false, fxY = null } = {}) {
  const box = el('div', 'panels' + (tall ? ' tall' : ''), '', stage);
  return defs.map((d, i) => {
    const p = el('div', `pn pn${i}${d.off ? ' off' : ''}`, `
      <b class="tab">${COLOR[i]} <small>[${d.tag}]</small></b>
      <div class="vf"><i class="cam">${d.cam ?? ''}</i><i class="xh"></i><i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i></div>
      <div class="info"><i class="face">${d.face ?? ''}</i><p><small>${d.label ?? 'SCORE'}:</small><span><b class="v">0</b><em>${d.unit ?? ''}</em></span><i class="x"></i></p></div>`, box);
    const vf = p.querySelector('.vf'), v = p.querySelector('.v'), x = p.querySelector('.x'), cam = p.querySelector('.cam');
    if (fxY != null) vf.style.setProperty('--fy', fxY + '%');
    let lastV = null, lastX = null;
    return {
      el: p, vf, cam,
      // Judgement word inside this card's viewfinder (lower part, away from the crosshair centre).
      judge(kind, text, sub = '') {
        vf.querySelector('.pw')?.remove();
        const top = /perfect|great|good/.test(kind), bad = /miss|fail|wrong|slip|late|early/.test(kind), perfect = /perfect|big/.test(kind) && !bad;
        const w = el('div', `pw ${kind.split(' ').map((k) => (k === 'big' ? 'big' : 'w-' + k)).join(' ')}${perfect ? ' stop' : ''}`, '', vf);
        // Sized to the card: the word spans about 90% of the viewfinder whatever its length.
        w.style.setProperty('--n', Math.max(4, [...text].length));
        w.innerHTML = `<span data-t="${text}">${text}</span>${sub ? `<small data-t="${sub}">${sub}</small>` : ''}`;
        clearTimeout(p._w);
        p._w = setTimeout(() => w.remove(), kind.includes('big') ? 900 : WORD_MS);
        // Juice sits behind the word (lower layer): great hits flash the viewfinder white and burst; perfect
        // ones hold the pop for a beat (hit-stop on the effect only) and shake the scene. Good: a punch only.
        if (top) {
          const big = /perfect|big/.test(kind);
          burst(vf, 50, fxY ?? 46, LIGHT[i], big ? 12 : 8, big, { down: fxY != null, delay: perfect ? 60 : 0 });
        }
        flash(p, 'hit', 260);
        p.getAnimations().forEach((a) => { if (!a.animationName) a.cancel(); });
        p.animate(perfect ? [{ transform: 'scale(1.06)' }, { transform: 'scale(1.06)', offset: 0.24 }, { transform: 'scale(1)' }] : [{ transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: perfect ? 250 : 180, easing: EASE });
        if (/perfect|great/.test(kind) && !bad) { flashOnce(vf, fxY); if (/perfect/.test(kind)) setTimeout(() => shake(stage), 60); }
        if (bad) vf.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'translateX(0)' }], { duration: 300, easing: EASE }), p.classList.add('oops'), setTimeout(() => p.classList.remove('oops'), 320);
      },
      pulse() { p.animate([{ transform: 'scale(1.035)' }, { transform: 'scale(1)' }], { duration: 220, easing: EASE }); },
      set(value, times) {
        if (value !== lastV) { lastV = value; v.textContent = value; }
        const xs = times == null || times === 0 ? '' : typeof times === 'string' ? times : 'x' + times;
        if (xs !== lastX) { lastX = xs; x.textContent = xs; }
      },
      state(cls, on) { p.classList.toggle(cls, on); },
    };
  });
}
