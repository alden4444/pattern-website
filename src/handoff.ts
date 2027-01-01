import { drawMark, lerp, span } from './mark';
import { scene } from './scene';

const NIGHT = '#0b1736', DEEP = '#1b62de', BLUE = '#3581fa', B80 = '#5d9afb', B60 = '#86b3fc', B40 = '#aecdfd', B20 = '#d7e6fe', WHITE = '#ffffff';

/** One platform: it sends the first job to a person and the next to a Pathfinder. */
export function handoff(host: HTMLElement, calm: boolean) {
  const steps = host.querySelectorAll('.step');
  scene(host, host.querySelector('canvas')!, (ctx, w, h, p) => {
    const wide = w > h, y = h * 0.76, base = y + (h - y) * 0.34, u = wide ? Math.min(150, h * 0.17) : w * 0.19;
    const robots = p > 0.44, done = robots ? span(p, 0.82, 0.89) : span(p, 0.36, 0.42);
    steps[0].classList.toggle('past', robots);
    steps[1].classList.toggle('lit', robots);

    ctx.fillStyle = B20; ctx.fillRect(0, y, w, h - y);

    const px = lerp(-0.16 * w - u, w * (wide ? 0.84 : 0.79), span(p, 0.03, 0.4));
    const rx = lerp(-0.12 * w - u, w * (wide ? 0.54 : 0.21), span(p, 0.44, 0.84));
    const cw = wide ? Math.min(w * 0.264, h * 0.44) : Math.min(w * 0.54, h * 0.25), ch = cw * 0.42;
    const dx = w * (wide ? 0.785 : 0.68), dy = wide ? h * 0.367 : y - h * 0.167;

    // The job goes down a line from Pulse to whoever does it.
    const on = robots ? span(p, 0.52, 0.62) : span(p, 0.1, 0.2) * (1 - span(p, 0.4, 0.44));
    if (on > 0) {
      const x = robots ? rx : px, from = dy + ch / 2, to = base - u * 1.16, mid = (from + to) / 2;
      ctx.globalAlpha = on;
      ctx.strokeStyle = ctx.fillStyle = DEEP;
      ctx.lineWidth = wide ? 3 : 2;
      ctx.beginPath(); ctx.moveTo(dx, from); ctx.lineTo(dx, mid); ctx.lineTo(x, mid); ctx.lineTo(x, to); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, to, wide ? 7 : 5, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    card(ctx, dx - cw / 2, dy, cw, ch, robots, done);
    runner(ctx, px, base, u);
    robot(ctx, rx, base, u);
  }, calm ? 1 : null);
}

/** Pulse: who has the job, and a tick when it is done. */
function card(ctx: CanvasRenderingContext2D, x: number, cy: number, w: number, h: number, robots: boolean, done: number) {
  const r = h * 0.27, bx = x + h * 0.5;
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.moveTo(x, cy - h / 2); ctx.lineTo(x + w - h / 2, cy - h / 2); ctx.arc(x + w - h / 2, cy, h / 2, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x, cy + h / 2); ctx.fill();
  ctx.fillStyle = B20; ctx.beginPath(); ctx.arc(bx, cy, r, 0, 7); ctx.fill();
  if (robots) drawMark(ctx, { x: bx, y: cy - r * 0.18, size: r * 0.4, form: 1, from: BLUE, to: BLUE });
  else {
    ctx.fillStyle = DEEP;
    ctx.beginPath(); ctx.arc(bx, cy - r * 0.28, r * 0.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(bx, cy + r * 0.62, r * 0.55, Math.PI, 0); ctx.fill();
  }
  ctx.fillStyle = B60; ctx.fillRect(x + h, cy - h * 0.13, w * 0.3, h * 0.075);
  ctx.fillStyle = B40; ctx.fillRect(x + h, cy + h * 0.07, w * 0.19, h * 0.075);
  if (done <= 0) return;
  const s = h * 0.17 * done, tx = x + w - h * 0.5;
  ctx.fillStyle = DEEP; ctx.beginPath(); ctx.arc(tx, cy, s, 0, 7); ctx.fill();
  ctx.strokeStyle = WHITE; ctx.lineWidth = s * 0.22;
  ctx.beginPath(); ctx.moveTo(tx - s * 0.45, cy); ctx.lineTo(tx - s * 0.1, cy + s * 0.36); ctx.lineTo(tx + s * 0.48, cy - s * 0.34); ctx.stroke();
}

/** Boxes and discs in units of the vehicle's size, from its top-left. */
const brush = (ctx: CanvasRenderingContext2D, u: number) => ({
  box: (c: string, x: number, y: number, w: number, h: number, r = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x * u, y * u, w * u, h * u, r * u); ctx.fill(); },
  disc: (c: string, x: number, y: number, r: number) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x * u, y * u, r * u, 0, 7); ctx.fill(); },
});

/** A ramp worker driving a tug, pulling a cart of bags. */
function runner(ctx: CanvasRenderingContext2D, x: number, base: number, u: number) {
  ctx.save();
  ctx.translate(x - u * 0.6, base - u * 0.97);
  const { box, disc } = brush(ctx, u);
  box(B60, -0.88, 0.42, 0.3, 0.22); box(DEEP, -0.56, 0.36, 0.26, 0.28); box(B40, -0.28, 0.45, 0.2, 0.19); box(B80, -0.8, 0.24, 0.27, 0.17);
  box(WHITE, -0.96, 0.64, 0.94, 0.12); box(NIGHT, -0.02, 0.71, 0.2, 0.03);
  box(NIGHT, 0.34, 0.14, 0.21, 0.42, 0.08); box(NIGHT, 0.36, 0.44, 0.34, 0.13, 0.05); box(WHITE, 0.34, 0.3, 0.21, 0.045);
  ctx.strokeStyle = NIGHT;
  ctx.lineWidth = u * 0.067; ctx.beginPath(); ctx.moveTo(u * 0.467, u * 0.213); ctx.lineTo(u * 0.613, u * 0.353); ctx.lineTo(u * 0.747, u * 0.32); ctx.stroke();
  disc(NIGHT, 0.45, 0.02, 0.1);
  ctx.lineWidth = u * 0.027; ctx.beginPath(); ctx.moveTo(u * 0.72, u * 0.26); ctx.lineTo(u * 0.84, u * 0.5); ctx.stroke();
  ctx.fillStyle = DEEP;
  ctx.beginPath(); ctx.moveTo(u * 0.16, u * 0.86); ctx.lineTo(u * 0.16, u * 0.38); ctx.lineTo(u * 0.3, u * 0.38); ctx.lineTo(u * 0.3, u * 0.56); ctx.lineTo(u * 0.74, u * 0.56); ctx.lineTo(u * 0.74, u * 0.46); ctx.lineTo(u * 0.9, u * 0.46); ctx.arc(u * 0.9, u * 0.76, u * 0.3, -Math.PI / 2, 0); ctx.lineTo(u * 1.2, u * 0.86); ctx.fill();
  for (const [cx, r] of [[-0.76, 0.09], [-0.22, 0.09], [0.38, 0.1], [0.98, 0.1]]) disc(NIGHT, cx, 0.87, r);
  ctx.restore();
}

/** A Pathfinder, loaded. */
function robot(ctx: CanvasRenderingContext2D, x: number, base: number, u: number) {
  ctx.save();
  ctx.translate(x - u * 0.6, base - u * 0.97);
  const { box, disc } = brush(ctx, u);
  box(WHITE, 0.04, 0, 1.12, 0.68);
  drawMark(ctx, { x: u * 0.32, y: u * 0.27, size: u * 0.13, form: 1, from: BLUE, to: BLUE });
  box(NIGHT, 0.62, 0.06, 0.48, 0.6);
  box(DEEP, 0.65, 0.46, 0.21, 0.2); box(B60, 0.88, 0.5, 0.19, 0.16); box(B40, 0.65, 0.3, 0.16, 0.14); box(B80, 0.83, 0.32, 0.24, 0.16);
  box(DEEP, 0, 0.68, 1.2, 0.025); box(WHITE, 0, 0.705, 1.2, 0.17);
  disc(NIGHT, 0.26, 0.87, 0.1); disc(NIGHT, 0.92, 0.87, 0.1);
  ctx.restore();
}
