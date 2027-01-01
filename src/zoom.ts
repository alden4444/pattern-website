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

/** The camera flies to the middle of the P's round bowl, the widest part of the logo. A circle this big fits around it. */
const BOWL = { x: 0.5, y: -0.5, r: 0.5 };
/** The order the pieces clear in, starting with the two we fly through. */
const ORDER = [3, 0, 1, 2, 4];

/** Gathers speed, holds it, then settles. 0 to 1 in both directions. */
const IN = 0.34, OUT = 0.12;
const travel = (p: number) => {
  const top = 1 / (1 - IN / 2 - OUT / 2);
  if (p < IN) return (top * p * p) / (2 * IN);
  if (p < 1 - OUT) return top * (p - IN / 2);
  return 1 - (top * (1 - p) * (1 - p)) / (2 * OUT);
};

export function zoom(host: HTMLElement, calm: boolean) {
  if (calm) return;
  const inside = host.querySelector<HTMLElement>('.inside')!, words = inside.querySelector<HTMLElement>('.row-text')!, photo = inside.querySelector<HTMLElement>('.panel')!;
  let size = '', fit = { s: 1, x: 0, y: 0, curve: 0 };
  // How far the photo has to grow and move from its place in the page to fill the screen.
  const measure = (w: number, h: number) => {
    photo.style.transform = photo.style.borderRadius = '';
    const a = inside.getBoundingClientRect(), b = photo.getBoundingClientRect();
    fit = { s: Math.max(w / b.width, h / b.height) * 1.01, x: w / 2 - (b.left - a.left + b.width / 2), y: h / 2 - (b.top - a.top + b.height / 2), curve: parseFloat(getComputedStyle(photo).borderTopLeftRadius) };
  };
  scene(host, host.querySelector('canvas')!, (ctx, w, h, scroll) => {
    if (size !== (size = `${w} ${h}`)) measure(w, h);
    const p = Math.min(1, scroll / 0.95), wide = w > h;
    // First through the logo, with the photo filling the screen behind it. Then the photo settles into its place and the words arrive.
    const q = Math.min(1, p / 0.66), full = 1 - span(p, 0.6, 0.97), near = 1 + 0.08 * span(p, 0, 0.8);
    photo.style.transform = full > 0 ? `translate(${fit.x * full}px, ${fit.y * full}px) scale(${1 + (fit.s * near - 1) * full})` : '';
    photo.style.borderRadius = full > 0 ? `${fit.curve * (1 - full)}px 0 0 0` : '';
    const read = span(p, 0.82, 1);
    words.style.opacity = String(read);
    words.style.translate = read < 1 ? `0 ${(1 - read) * 32}px` : '';
    if (q === 1) return;
    const from = wide ? Math.min(h * 0.17, w * 0.14) : Math.min(w * 0.22, h * 0.15);
    // Each step magnifies by the same amount, so the speed feels even. It goes a little further than it has to, so the last white leaves quickly.
    const u = from * Math.pow((1.3 * Math.hypot(w, h)) / 2 / BOWL.r / from, travel(q));
    // The bowl starts where it sits in the logo and drifts to the middle of the screen.
    const drift = 1 - span(q, 0.08, 0.8);
    const x = w / 2 + BOWL.x * (from * drift - u), y = h / 2 + BOWL.y * (from * drift - u);
    const logo = new Path2D();
    for (const t of TILES) t.draw(logo, x, y, u);
    const left = ORDER.map((i) => 1 - span(q, 0.36 + i * 0.04, 0.64 + i * 0.04));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fill(logo);
    ctx.globalCompositeOperation = 'source-over';
    // One blue under all five, so no line shows where they meet.
    ctx.fillStyle = '#86b3fc';
    ctx.globalAlpha = Math.min(...left);
    ctx.fill(logo);
    TILES.forEach((t, i) => {
      if (left[i] <= 0) return;
      const one = new Path2D();
      t.draw(one, x, y, u);
      ctx.globalAlpha = left[i];
      ctx.fillStyle = t.color;
      ctx.fill(one);
    });
    ctx.globalAlpha = 1;
  }, null, { lead: 0.55, glide: 130 });
}
