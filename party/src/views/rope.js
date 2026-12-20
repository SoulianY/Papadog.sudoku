// 밧줄 오르기 view: a circus-tent gym; the rope, the climbing wall and the cheering floor scroll down as
// 하루 climbs; goal flag on the rope, bell at the top. Cards: left hand / height / right hand.
// Per-frame motion is transform only.
import { bell as bellArt, crowd, flagArt } from '../art.js';
import { handArt, hero, heroClimber } from '../chars.js';
import { burst, el, flash, minus, size, word } from './fx.js';
import { panels } from './panels.js';
import { scene } from './scene.js';

const STEP = 16; // px per step
const ROPE_TILE = 24; // px, rope texture period
const WALL_TILE = 180; // px, climbing-wall texture period

export function mount(ctx, g) {
  const { stage } = ctx;
  stage.className = 'stage bg-gym';
  scene(stage, 'gym');
  const play = el('div', 'play', '', stage);
  const wall = el('div', 'holds', '', play);
  const world = el('div', 'rope-world', '', play);
  const ground = el('div', 'ground', `<i class="mat"></i><i class="gcrowd">${crowd('stick', 31)}</i>`, world);
  const rope = el('div', 'rope', '<i></i>', world);
  const ropeTex = rope.firstChild;
  const ticks = el('div', 'ticks', '', world);
  for (let k = 0; k <= g.p.top; k += 2) el('div', 'tick' + (k % 10 === 0 ? ' big' : ''), k % 10 === 0 ? `<b>${k}</b>` : '', ticks).style.top = -k * STEP + 'px';
  const flag = el('div', 'flag', `${flagArt()}<span>GOAL ${g.p.goal}</span>`, world);
  const bell = el('div', 'bell', `<i class="hook"></i>${bellArt()}`, world);
  const climber = el('div', 'climber', heroClimber(), play);
  // Second parallax layer: the tent decorations sink slowly as the climb goes up.
  const decor = [...stage.querySelectorAll('.bd-bunting, .bd-balloon, .bd-drum')];
  let lastDecor = -1;
  const bar = el('div', 'minibar', `<i class="fill"></i><i class="goal"></i><b>${bellArt()}</b>`, play);
  const fill = bar.querySelector('.fill');
  bar.querySelector('.goal').style.bottom = (g.p.goal / g.p.top) * 100 + '%';
  const handCam = (r) => `<i class="ropecam"></i><i class="handcam" style="--r:${r}deg">${handArt()}</i>`;
  const cards = panels(stage, [
    { tag: '왼손', face: handArt(), label: 'GRAB', cam: handCam(-12) },
    { tag: '높이', face: hero('happy'), label: 'HEIGHT', unit: ` / ${g.p.goal}`, off: false, cam: `<i class="meter"><i></i><b style="bottom:${(g.p.goal / g.p.top) * 100}%"></b></i>` },
    { tag: '오른손', face: handArt(), label: 'GRAB', cam: handCam(12) },
  ]);
  cards[1].state('info', true);
  const meter = cards[1].cam.querySelector('.meter i');
  const grabs = [0, 0, 0];
  cards[0].set('0', null); cards[2].set('0', null); cards[1].set('0', null);
  let shown = 0, passed = false, side = '', lastH = -1;

  return {
    draw() {
      shown += (g.h - shown) * 0.35;
      const H = size(play).h, base = H * 0.58;
      const y = (k) => base - (k - shown) * STEP;
      const off = shown * STEP;
      ropeTex.style.transform = `translateY(${((off % ROPE_TILE) - ROPE_TILE).toFixed(1)}px)`;
      wall.style.transform = `translateY(${(((off * 0.45) % WALL_TILE) - WALL_TILE).toFixed(1)}px)`;
      const dy = Math.round(Math.min(off * 0.22, 140));
      if (dy !== lastDecor) { lastDecor = dy; decor.forEach((d) => { d.style.translate = `0 ${dy}px`; }); }
      ticks.style.transform = `translateY(${y(0).toFixed(1)}px)`;
      flag.style.transform = `translateY(${y(g.p.goal).toFixed(1)}px)`;
      bell.style.transform = `translate(-50%, ${(y(g.p.top) - 46).toFixed(1)}px)`;
      ground.style.transform = `translateY(${(y(0) + 64).toFixed(1)}px)`;
      const now = g.h >= g.p.goal;
      if (now !== passed) {
        passed = now;
        flag.classList.toggle('passed', now);
        if (now) { burst(play, 74, (y(g.p.goal) / H) * 100, '#ffe14a', 10); cards[1].judge('perfect', 'GOAL!'); }
      }
      const sd = String(g.side ?? '');
      if (sd !== side) { side = sd; climber.dataset.side = sd; }
      if (g.h !== lastH) {
        lastH = g.h;
        const f = Math.min(1, g.h / g.p.top);
        fill.style.transform = `scaleY(${f})`;
        meter.style.transform = `scaleY(${f})`;
        cards[1].set(String(g.h), null);
      }
    },
    on(e) {
      if (e.k === 'climb') {
        ctx.sound('climb');
        flash(climber, 'pull', 180);
        grabs[e.b]++;
        cards[e.b].set(String(grabs[e.b]), null);
        cards[e.b].state('grab', true);
        cards[2 - e.b].state('grab', false);
        cards[e.b].state('bad', false);
      }
      if (e.k === 'slip') {
        ctx.sound('slip');
        minus(play, 30, 46, '−1칸');
        cards[e.b].judge('slip', 'SLIP!');
        cards[e.b].state('bad', true);
        flash(climber, 'slip', 420);
      }
      if (e.k === 'top') { ctx.sound('bell'); bell.classList.add('ring'); burst(play, 50, 30, '#ffe14a', 12); word(play, 'best', 50, 22, 'TOP!', 800); }
    },
    pad: () => [{ label: '왼손', icon: 'hand' }, { off: true }, { label: '오른손', icon: 'hand' }],
    lcd: (t) => ({ time: Math.max(0, g.p.T - t) }),
    prog: () => g.h,
  };
}
