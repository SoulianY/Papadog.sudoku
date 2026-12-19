// 단체 사진 view: three friends in the viewfinder, Papadog behind the camera; shots land on the film strip.
import { dogCamera, friend } from '../art.js';
import { pose } from '../games/photo.js';
import { el, flash, word } from './fx.js';

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-studio';
  const finder = el('div', 'finder', '<i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i><i class="cross"></i>', stage);
  const row = el('div', 'friends', '', finder);
  const seats = [0, 1, 2].map((f) => {
    const s = el('div', 'seat', '', row);
    s.dataset.pose = '';
    return s;
  });
  el('div', 'camera', dogCamera(), stage);
  const white = el('div', 'flashlight', '', stage);
  ctx.filmMode('photo', g.p);

  return {
    draw(t) {
      seats.forEach((s, f) => {
        const ps = pose(g.p, f, Math.max(0, t));
        if (s.dataset.pose !== ps) { s.dataset.pose = ps; s.innerHTML = friend(f, ps); }
      });
    },
    on(e) {
      if (!['best', 'good', 'fail'].includes(e.k)) return;
      flash(white, 'on', 160);
      flash(finder, 'snap', 250);
      word(stage, e.k, 50, 66, undefined, 700);
      ctx.addShot(e);
      ctx.sound(e.k === 'fail' ? 'boo' : 'shutter');
      if (e.k !== 'fail') setTimeout(() => ctx.sound(e.k === 'best' ? 'perfect' : 'good'), 120);
    },
    pad: () => [{ off: true }, { label: '셔터', icon: 'shutter', wait: g.films === 0 }, { off: true }],
    lcd: (t) => ({ time: Math.max(0, g.p.T - t) }),
    prog: () => g.count(),
  };
}
