import { clamp, drawMark, gradientAt, lerp, span } from './mark';
import { evening, pathfinder } from './ramp-scene';
import { scene } from './scene';

/** The logo folds into a small sun for dusk and unfolds again in white for the night. Meanwhile the taxiway lights come on, and a Pathfinder keeps working. */
export function sunset(host: HTMLElement, calm: boolean) {
  const refined = document.documentElement.classList.contains('refined');
  const canvas = host.querySelector('canvas')!;
  const words = host.querySelector<HTMLElement>('[data-harmony]')!;

  scene(host, canvas, (ctx, w, h, p) => {
    const q = clamp(p / 0.86);
    const sky = gradientAt(refined ? evening.sky : [[0, '#ffcb05'], [0.3, '#ff9f2e'], [0.52, '#f77f6b'], [0.72, '#4a4f9a'], [1, '#0b1736']], q);
    const ground = gradientAt([[0, '#1c1e22'], [0.6, '#1b2138'], [1, '#142552']], q);
    words.classList.toggle('lit', q > 0.6);
    const y = h * 0.74;
    const wide = w > h;
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // The logo stays in one place: it folds into a small sun for dusk, then unfolds again in white for the night.
    const u = wide ? Math.min(h * 0.165, w * 0.112) : Math.min(h * 0.082, w * 0.18);
    // Level with the headline on wide screens; halfway between the words and the ground on phones.
    const top = wide ? words.offsetTop + parseFloat(getComputedStyle(words.firstElementChild!).fontSize) * 0.14 : (words.offsetTop + words.offsetHeight + y - u * 3) / 2;
    const night = q > 0.5, form = night ? clamp((q - 0.56) / 0.32) : 1 - clamp((q - 0.06) / 0.34), grown = span(form, 0, 0.9);
    drawMark(ctx, {
      x: w * (wide ? 0.79 : 0.74),
      y: top + u * lerp(1.5, 1, grown),
      size: u * lerp(0.62, 1, grown),
      form,
      from: gradientAt([[0, refined ? '#eda94a' : '#f47c00'], [0.5, refined ? '#ffe2b0' : '#ff4f1f'], [0.8, '#ffd9a0'], [1, '#ffffff']], q),
      to: night ? '#ffffff' : '#3581fa',
      base: night ? undefined : '#ffffff',
    });

    ctx.fillStyle = ground;
    ctx.fillRect(0, y, w, h - y);

    // Taxiway lights
    const gap = wide ? w / 16 : w / 7;
    const n = Math.ceil(w / gap);
    for (let i = 0; i < n; i++) {
      const on = span(q, 0.5 + (i / n) * 0.28, 0.56 + (i / n) * 0.28);
      ctx.fillStyle = on > 0 ? '#5d9afb' : '#3a3f4a';
      ctx.globalAlpha = on > 0 ? lerp(0.35, 1, on) : 0.8;
      ctx.beginPath();
      ctx.arc((i + 0.5) * gap, y, gap * (refined ? 0.045 : 0.09), Math.PI, 0);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Centre line
    const cy = y + (h - y) * 0.56;
    ctx.fillStyle = '#ffcb05';
    const dash = wide ? 76 : 44;
    for (let x = 0; x < w; x += dash * 1.6) ctx.fillRect(x, cy, dash, refined ? 4 : 7);

    if (refined) pathfinder(ctx, lerp(-0.1 * w, 1.1 * w, p), cy, wide ? Math.min(1.06, h / 850) : 0.6, span(q, 0.45, 0.7));
    else robot(ctx, lerp(-0.1 * w, 1.1 * w, p), cy, wide ? Math.min(150, h * 0.17) : 92, span(q, 0.45, 0.7));

    // Ease the ground into the night section below.
    const end = span(p, 0.84, 1);
    if (end > 0) {
      ctx.globalAlpha = end;
      const g = ctx.createLinearGradient(0, y, 0, h);
      g.addColorStop(0, '#0b173600');
      g.addColorStop(1, '#0b1736');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, w, h - y);
      ctx.globalAlpha = 1;
    }
  }, calm ? 0.8 : null);
}

/** Side view of a Pathfinder: white box, open cabin of bags, hazard stripe, quarter-circle headlight. */
export function robot(ctx: CanvasRenderingContext2D, x: number, base: number, u: number, night: number) {
  ctx.save();
  ctx.translate(x - u * 0.6, base - u * 0.92);
  if (night > 0) {
    const beam = ctx.createLinearGradient(u * 1.2, 0, u * 3.4, 0);
    beam.addColorStop(0, `rgba(255,235,170,${0.55 * night})`);
    beam.addColorStop(1, 'rgba(255,235,170,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(u * 1.19, u * 0.74); ctx.lineTo(u * 3.4, u * 0.55); ctx.lineTo(u * 3.4, u * 1.05); ctx.lineTo(u * 1.19, u * 0.84);
    ctx.fill();
  }
  const box = (c: string, bx: number, by: number, bw: number, bh: number, r = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(bx * u, by * u, bw * u, bh * u, r * u); ctx.fill(); };
  box('#ffffff', 0.04, 0, 1.12, 0.66, 0.03);
  drawMark(ctx, { x: u * 0.32, y: u * 0.27, size: u * 0.13, form: 1, from: '#3581fa', to: '#3581fa' });
  box('#2a2e38', 0.62, 0.06, 0.48, 0.6);
  box('#c9302c', 0.65, 0.46, 0.21, 0.18, 0.02); box('#3581fa', 0.88, 0.5, 0.19, 0.14, 0.02);
  box('#e9b9d8', 0.65, 0.3, 0.16, 0.15, 0.03); box('#5fb7a8', 0.83, 0.32, 0.24, 0.16, 0.02); box('#8a8f99', 0.67, 0.14, 0.26, 0.15, 0.02);
  box('#ffcb05', 0, 0.64, 1.2, 0.035);
  box('#ffffff', 0, 0.675, 1.2, 0.2, 0.03);
  ctx.fillStyle = night > 0.2 ? '#ffe9a8' : '#aecdfd';
  ctx.beginPath(); ctx.moveTo(u * 1.17, u * 0.85); ctx.arc(u * 1.17, u * 0.85, u * 0.13, Math.PI, Math.PI * 1.5); ctx.fill();
  ctx.fillStyle = '#0d0f14';
  for (const cx of [0.26, 0.92]) { ctx.beginPath(); ctx.arc(u * cx, u * 0.87, u * 0.085, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
