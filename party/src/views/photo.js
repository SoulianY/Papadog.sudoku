// 단체 사진 view (the mock-up's own scene): three friends posing on a lit runway between photographers,
// Papadog's camera at the runway end, and three colour cards = three cameras, one per friend.
// The shot's one verdict pops in the GREEN (shutter) card; the friends on the runway stay uncovered (UX §2.7).
import { friend, hero, heroCamera } from '../chars.js';
import { pose } from '../games/photo.js';
import { el, flash, sfx } from './fx.js';
import { panels } from './panels.js';
import { scene } from './scene.js';

const SPARKS = '<i class="sp" style="left:12%;top:16%"></i><i class="sp" style="right:14%;top:30%;width:8px;height:8px"></i><i class="sp" style="left:20%;bottom:22%;width:7px;height:7px"></i>';

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-studio';
  const bd = scene(stage, 'photo', { seed: 23 });
  const play = el('div', 'play', '', stage);
  const row = el('div', 'friends', '', play);
  const seats = [0, 1, 2].map(() => {
    const s = el('div', 'seat', '', row);
    s.dataset.pose = '';
    return s;
  });
  const cam = el('div', 'camera', heroCamera(), play);
  const white = el('div', 'flashlight', '', stage);
  const cards = panels(stage, [0, 1, 2].map((f) => ({
    tag: `CAM ${f + 1}`, face: friend(f, 'smile'), label: 'SMILE', unit: ' shots',
    cam: `<i class="spot"></i>${SPARKS}<i class="fc"></i>`,
  })));
  cards[1].el.querySelector('.face').innerHTML = hero('focus');
  const closeups = cards.map((c) => c.cam.querySelector('.fc'));
  const smiles = [0, 0, 0];
  cards.forEach((c) => c.set('0', null));
  ctx.filmMode('photo', g.p);

  return {
    draw(t) {
      seats.forEach((s, f) => {
        const ps = pose(g.p, f, Math.max(0, t));
        if (s.dataset.pose !== ps) {
          s.dataset.pose = ps;
          s.innerHTML = friend(f, ps, true);
          closeups[f].innerHTML = friend(f, ps);
        }
      });
    },
    on(e) {
      if (!['best', 'good', 'fail'].includes(e.k)) return;
      flash(white, 'on', 160);
      flash(cam, 'shoot', 260);
      flash(bd, 'flashing', 700);
      // Sound words stay low beside the camera, away from the friends' faces.
      sfx(play, 'FLASH!', 15, 84, -12);
      sfx(play, 'CLICK!', 85, 86, 10);
      e.faces.forEach((ps, f) => {
        const ok = ps === 'smile';
        if (ok) smiles[f]++;
        cards[f].set(String(smiles[f]), null);
      });
      // One verdict per shot, big, in the shutter (GREEN) card; the side cards only show each face.
      const [kind, word] = e.k === 'best' ? ['perfect', 'BEST SHOT!'] : e.k === 'good' ? ['good', 'GOOD!'] : ['fail', 'OOPS!'];
      cards[1].judge(kind + ' big', word);
      cards.forEach((c, f) => f !== 1 && c.pulse());
      ctx.addShot(e);
      ctx.sound(e.k === 'fail' ? 'boo' : 'shutter');
      if (e.k !== 'fail') setTimeout(() => ctx.sound(e.k === 'best' ? 'perfect' : 'good'), 120);
    },
    pad: () => [{ off: true }, { label: '셔터', icon: 'shutter', wait: g.films === 0 }, { off: true }],
    lcd: (t) => ({ time: Math.max(0, g.p.T - t) }),
    prog: () => g.count(),
  };
}
