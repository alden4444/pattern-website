import { drawMark, lerp, span } from './mark';
import { scene } from './scene';

/** Option 2's drawings: the same ramp as option 1, in true proportions and a narrow palette. Units: a Pathfinder is 180 wide and stands on y = 138. */
type Ctx = CanvasRenderingContext2D;
const rect = (c: Ctx, fill: string, x: number, y: number, w: number, h: number, r = 0) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const fill = (c: Ctx, color: string, d: string) => { c.fillStyle = color; c.fill(new Path2D(d)); };
const line = (c: Ctx, color: string, width: number, d: string) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(new Path2D(d)); };
const disc = (c: Ctx, color: string, x: number, y: number, r: number) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const wheel = (c: Ctx, x: number, y: number, r: number) => { disc(c, '#10151f', x, y, r); disc(c, '#8f9bb0', x, y, r * 0.42); };
const shadow = (c: Ctx, x: number, y: number, rx: number, ry: number, a: number) => { c.fillStyle = `rgba(11,23,54,${a})`; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
const bag = (c: Ctx, x: number, y: number, w: number, h: number, color: string) => { line(c, '#0b1736', 1.5, `M${x + w * 0.36} ${y}v-3h${w * 0.28}v3`); rect(c, color, x, y, w, h, 2.5); };
const place = (c: Ctx, x: number, base: number, s: number, draw: () => void) => { c.save(); c.translate(x - 90 * s, base - 138 * s); c.scale(s, s); draw(); c.restore(); };

export function pathfinder(c: Ctx, x: number, base: number, s: number, night = 0) {
  place(c, x, base, s, () => {
    shadow(c, 90, 139, 98, 5, 0.35);
    if (night > 0) {
      const beam = c.createLinearGradient(178, 0, 480, 0);
      beam.addColorStop(0, `rgba(255,240,200,${0.4 * night})`); beam.addColorStop(1, 'rgba(255,240,200,0)');
      fill(c, beam as unknown as string, 'M177 108L480 84V150L177 117Z');
    }
    rect(c, '#1a2747', 98, 4, 74, 94);
    bag(c, 102, 72, 34, 25, '#2c4a86'); bag(c, 139, 76, 30, 21, '#d7e6fe'); bag(c, 104, 50, 30, 19, '#8fa3c4'); bag(c, 137, 53, 32, 20, '#5d9afb'); bag(c, 112, 30, 38, 17, '#4a5d86');
    rect(c, '#f4f7fc', 5, 3, 94, 96);
    line(c, '#dde6f3', 1, Array.from({ length: 11 }, (_, i) => `M5.500 ${11 + i * 8}H98.500`).join(''));
    drawMark(c, { x: 52, y: 43, size: 19, form: 1, from: '#3581fa', to: '#3581fa' });
    rect(c, '#ffffff', 3, 0, 174, 5, 2); rect(c, '#ffffff', 171, 3, 5, 96);
    rect(c, '#ffffff', 0, 98, 180, 29, 4); rect(c, '#dfe8f6', 0, 117, 180, 10, 4); rect(c, '#ffcb05', 0, 98, 180, 3);
    fill(c, night > 0.2 ? '#ffe9a8' : '#5d9afb', 'M177 117H164A13 13 0 0 1 177 104Z');
    wheel(c, 39, 125, 13); wheel(c, 138, 125, 13);
  });
}

/** A ramp worker on a tow tractor, pulling a cart of bags. */
function runner(c: Ctx, x: number, base: number, s: number) {
  place(c, x, base, s, () => {
    shadow(c, 14, 139, 172, 5, 0.35);
    bag(c, -140, 71, 38, 23, '#2c4a86'); bag(c, -99, 67, 36, 27, '#8fa3c4'); bag(c, -60, 73, 46, 21, '#d7e6fe'); bag(c, -132, 49, 36, 18, '#5d9afb'); bag(c, -92, 46, 42, 17, '#4a5d86');
    rect(c, '#ffffff', -148, 26, 146, 4, 2); rect(c, '#ffffff', -146, 28, 3, 68); rect(c, '#ffffff', -7, 28, 3, 68); rect(c, '#ffffff', -149, 94, 148, 7, 2);
    rect(c, '#10151f', -2, 103, 30, 3); rect(c, '#10151f', -140, 101, 132, 6);
    wheel(c, -118, 128, 10); wheel(c, -30, 128, 10);
    rect(c, '#10151f', 48, 56, 8, 34, 3);
    line(c, '#0b1736', 12, 'M66 78H92L102 96');
    fill(c, '#ffcb05', 'M57 78V46Q57 35 68 35H73Q82 35 84 44L87 78Z'); fill(c, '#ffffff', 'M57 58H85.200L85.800 63H57Z');
    line(c, '#0b1736', 7.5, 'M73 45L89 62L105 60');
    disc(c, '#0b1736', 73, 23, 9.5);
    line(c, '#10151f', 3.5, 'M114 78L106 56');
    fill(c, '#1b62de', 'M24 126V82Q24 78 28 78H45V92H104V80Q104 75 109 75H148Q180 78 180 110V126Z'); fill(c, '#123f93', 'M24 112H180V126H24Z');
    line(c, '#ffffff', 3.5, 'M37 78V4M119 75L112 4'); rect(c, '#ffffff', 30, 0, 92, 5, 2.5);
    fill(c, '#d7e6fe', 'M180 108H168A12 12 0 0 1 176 97Z');
    wheel(c, 54, 125, 13); wheel(c, 150, 125, 13);
  });
}

/** The flight they are both working on: the tail of a parked aircraft, running off the right edge. x is the tip of the tail cone. */
function aircraft(c: Ctx, x: number, ground: number, s: number) {
  c.save(); c.translate(x, ground - 150 * s); c.scale(s, s);
  shadow(c, 430, 150, 400, 5, 0.25);
  fill(c, '#8f9bb0', 'M312 92h7v46h-7z'); wheel(c, 304, 138, 12); wheel(c, 327, 138, 12);
  fill(c, '#1b62de', 'M34 12L-4 -104Q-7 -112 2 -112H36Q42 -112 46 -106L128 2Z');
  const body = 'M4 17C50 4 110 -4 190 -4H960V100H270C170 98 60 56 4 33Q-5 25 4 17Z';
  fill(c, '#ffffff', body);
  c.save(); c.clip(new Path2D(body)); fill(c, '#dfe8f6', 'M0 30C80 52 170 68 300 68H960V104H0Z'); c.restore();
  fill(c, '#b9cae6', 'M58 24L16 10Q12 7 18 6H48Q54 6 60 9L142 32Z');
  for (let i = 0; i < 34; i++) rect(c, '#33466e', 214 + i * 19, 24, 7, 11, 3.5);
  line(c, '#b9cae6', 1.5, 'M176 20h17v40h-17z');
  fill(c, '#b9cae6', 'M272 74C304 66 424 66 560 72V86C424 92 314 88 272 74Z');
  c.restore();
}

/** One platform, first with a person, then with a Pathfinder behind them. */
export function handoffRefined(host: HTMLElement, calm: boolean) {
  const steps = host.querySelectorAll('.step');
  scene(host, host.querySelector('canvas')!, (ctx, w, h, p) => {
    const wide = w > h, y = h * 0.74, cy = y + (h - y) * (wide ? 0.52 : 0.55), s = wide ? Math.min(w / 1360, h / 850) : Math.min(w / 780, h / 1500);
    steps[0].classList.toggle('past', p > 0.44);
    steps[1].classList.toggle('lit', p > 0.44);

    const sky = ctx.createLinearGradient(0, 0, 0, y);
    sky.addColorStop(0, '#b9d4ff'); sky.addColorStop(0.7, '#e2edff'); sky.addColorStop(1, '#f1f0f0');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, y);
    ctx.fillStyle = '#323a4b'; ctx.fillRect(0, y, w, h - y);
    aircraft(ctx, w * (wide ? 0.62 : 0.36), y + 5 * s, wide ? Math.min(w / 980, h / 610) : Math.min(w / 560, h / 1250));

    ctx.fillStyle = 'rgba(255,255,255,.55)';
    const dash = wide ? 50 : 30;
    for (let x = 0; x < w; x += dash * 1.84) ctx.fillRect(x, cy - 1.5, dash, 3);

    runner(ctx, lerp(-0.2 * w, w * (wide ? 0.79 : 0.8), span(p, 0.03, 0.4)), cy, s);
    pathfinder(ctx, lerp(-0.2 * w, w * (wide ? 0.44 : 0.24), span(p, 0.44, 0.84)), cy, s, 0);
  }, calm ? 1 : null);
}

export const evening = { sky: [[0, '#ffcb05'], [0.3, '#ffb648'], [0.52, '#e8937a'], [0.72, '#46538c'], [1, '#0b1736']] as [number, string][] };
