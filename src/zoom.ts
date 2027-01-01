import { span } from './mark';
import { scene } from './scene';

/**
 * The logo is a window. The scroll zooms into it, and the next part of the page is already waiting inside.
 * The page sits still underneath; only the white around the logo is drawn, so nothing has to be laid out while it moves.
 */
const TILES: { color: string; draw: (c: Path2D, x: number, y: number, u: number) => void }[] = [
  { color: '#3581fa', draw: (c, x, y, u) => { c.moveTo(x, y - 1.5 * u); c.lineTo(x, y - 0.5 * u); c.arc(x, y - 1.5 * u, u, Math.PI / 2, Math.PI); c.closePath(); } },
  { color: '#5d9afb', draw: (c, x, y, u) => { c.moveTo(x, y - 0.5 * u); c.arc(x, y - 0.5 * u, u, -Math.PI / 2, 0); c.closePath(); } },
  { color: '#86b3fc', draw: (c, x, y, u) => { c.moveTo(x, y - 0.5 * u); c.arc(x, y - 0.5 * u, u, 0, Math.PI / 2); c.closePath(); } },
  { color: '#aecdfd', draw: (c, x, y, u) => { c.moveTo(x, y + 0.5 * u); c.arc(x, y + 0.5 * u, u, Math.PI, Math.PI * 1.5); c.closePath(); } },
  { color: '#d7e6fe', draw: (c, x, y, u) => { c.moveTo(x - u, y + 0.5 * u); c.arc(x - u, y + 0.5 * u, u, 0, Math.PI / 2); c.closePath(); } },
];

export function zoom(host: HTMLElement, calm: boolean) {
  if (calm) return;
  const inside = host.querySelector<HTMLElement>('.inside')!, words = host.querySelector<HTMLElement>('.row-text')!;
  scene(host, host.querySelector('canvas')!, (ctx, w, h, scroll) => {
    const p = Math.min(1, scroll / 0.9), wide = w > h;
    inside.style.transform = p < 1 ? `scale(${1.14 - 0.14 * span(p, 0, 1)})` : '';
    words.style.opacity = String(span(p, 0.66, 0.92));
    if (p === 1) return;
    // Each bit of scroll magnifies by the same amount, so the speed feels constant.
    const from = wide ? Math.min(h * 0.19, w * 0.15) : Math.min(w * 0.24, h * 0.16);
    const u = from * Math.pow(Math.hypot(w, h) / 2 / 0.43 / from, Math.pow(p, 1.2)), x = w / 2, y = h / 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const logo = new Path2D();
    for (const t of TILES) t.draw(logo, x, y, u);
    // One blue under all five, so no white shows where they meet.
    ctx.fillStyle = '#86b3fc';
    ctx.fill(logo);
    for (const t of TILES) {
      const one = new Path2D();
      t.draw(one, x, y, u);
      ctx.fillStyle = t.color;
      ctx.fill(one);
    }
    // The blue clears and the page shows through.
    const clear = span(p, 0.16, 0.64);
    if (clear <= 0) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = clear;
    ctx.fill(logo);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }, null);
}
