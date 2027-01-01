import { follow } from './mark';

/**
 * A canvas pinned for a stretch of scroll. Progress eases toward the scroll position so wheel steps feel smooth.
 * lead: how much of a screen before it pins the progress starts. glide: how softly it follows, in ms.
 */
export function scene(host: HTMLElement, canvas: HTMLCanvasElement, draw: (ctx: CanvasRenderingContext2D, w: number, h: number, p: number) => void, calm: number | null, { lead = 0, glide = 95 } = {}) {
  const ctx = canvas.getContext('2d')!;
  let w = 0, h = 0, p = 0, target = 0, near = false, raf = 0, last = 0, first = true;

  const measure = () => {
    const r = canvas.getBoundingClientRect();
    if (r.width === w && r.height === h) return;
    w = r.width; h = r.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const paint = () => { if (w && h) { ctx.clearRect(0, 0, w, h); draw(ctx, w, h, p); } };
  const read = () => {
    if (calm !== null) return calm;
    const r = host.getBoundingClientRect();
    return Math.min(1, Math.max(0, (lead * h - r.top) / Math.max(1, r.height - h + lead * h)));
  };
  const tick = (now: number) => {
    raf = 0;
    target = read();
    p = first ? target : follow(p, target, last ? now - last : 16, glide);
    first = false;
    paint();
    last = p !== target && near ? now : 0;
    if (last) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (near && !raf) raf = requestAnimationFrame(tick); };

  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (!near) first = true; measure(); wake(); }, { rootMargin: '30% 0px' }).observe(host);
  addEventListener('scroll', wake, { passive: true });
  new ResizeObserver(() => { measure(); paint(); }).observe(canvas);
  measure();
  return { repaint: () => { measure(); paint(); } };
}
