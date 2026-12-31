import ramp from './ramp.json';
import { clamp, drawMark, gradientAt, lerp, span } from './mark';
import { scene } from './scene';

const FRAMES = ramp.skyline.length;
const COLS = ramp.skyline[0].length;
const SKY = '#e9ddd3';
const url = (i: number, sharp = false) => `${import.meta.env.BASE_URL}ramp/${sharp ? 'sharp/' : ''}${String(i).padStart(2, '0')}.webp`;

export function sunrise(host: HTMLElement, calm: boolean) {
  const canvas = host.querySelector('canvas')!;
  const hero = host.querySelector<HTMLElement>('[data-hero-copy]')!;
  const harmony = host.querySelector<HTMLElement>('[data-harmony]')!;
  const images: (HTMLImageElement | undefined)[] = [];
  const step = matchMedia('(max-width: 860px)').matches ? 2 : 1;

  // Light frames play while scrolling. When the page rests, a sharper copy of that one frame fades in.
  const thrifty = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
  let sharp: { frame: number; img: HTMLImageElement; alpha: number } | null = null;
  let rest = 0;
  const sharpen = (frame: number) => {
    const img = new Image();
    img.src = url(frame, true);
    img.decode().then(() => {
      if (frame !== current) return;
      sharp = { frame, img, alpha: calm ? 1 : 0 };
      const t0 = performance.now();
      const fade = (now: number) => {
        if (sharp?.img !== img) return;
        sharp.alpha = calm ? 1 : clamp((now - t0) / 260);
        stage.repaint();
        if (sharp.alpha < 1) requestAnimationFrame(fade);
      };
      requestAnimationFrame(fade);
    }).catch(() => {});
  };
  let current = -1;

  const nearest = (f: number) => {
    for (let d = 0; d < FRAMES; d++) {
      if (images[f - d]) return f - d;
      if (images[f + d]) return f + d;
    }
    return -1;
  };

  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number, p: number) => {
    const f = nearest(Math.round(clamp(p / 0.78) * (FRAMES - 1)));
    if (f < 0) return;
    const img = images[f]!;
    const line = ramp.skyline[f];
    const wide = w / h > 1;

    // The video is placed by its horizon, so the ground stays put while the camera rises.
    const ih = Math.max((1.16 * w * 9) / 16, 0.8 * h);
    const iw = (ih * 16) / 9;
    const left = wide ? w - iw : clamp(w / 2 - iw * 0.62, w - iw, 0);
    const horizon = lerp(wide ? 0.645 : 0.7, wide ? 0.7 : 0.72, span(p, 0, 0.8)) * h;
    const top = horizon - line[Math.round(COLS * 0.767)] * ih;

    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = SKY;
    ctx.fillRect(0, 0, w, h);
    if (sharp?.frame !== f) sharp = null;
    if (sharp?.alpha !== 1) ctx.drawImage(img, left, top, iw, ih);
    if (sharp) {
      ctx.globalAlpha = sharp.alpha;
      ctx.drawImage(sharp.img, left, top, iw, ih);
      ctx.globalAlpha = 1;
    }
    current = f;
    clearTimeout(rest);
    const pixels = iw * Math.min(devicePixelRatio || 1, 2);
    if (!sharp && !thrifty && pixels > img.naturalWidth * 1.05) rest = window.setTimeout(sharpen, 140, f);
    const fade = ctx.createLinearGradient(0, top, 0, top + ih * 0.16);
    fade.addColorStop(0, SKY);
    fade.addColorStop(1, SKY + '00');
    ctx.fillStyle = fade;
    ctx.fillRect(0, top - 1, w, ih * 0.16 + 1);

    // Everything in the sky is cut off by the terminal roof, so the sun really rises from behind it.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let c = 0; c < COLS; c++) ctx.lineTo(left + (c / (COLS - 1)) * iw, top + line[c] * ih);
    ctx.lineTo(w, 0);
    ctx.closePath();
    ctx.clip();

    const day = span(p, 0.68, 0.95);
    if (day > 0) {
      const g = ctx.createLinearGradient(0, 0, 0, horizon);
      g.addColorStop(0, '#b9d4ff');
      g.addColorStop(1, '#eaf2ff');
      ctx.globalAlpha = day;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    const rise = span(p, 0, 0.55);
    const r0 = wide ? Math.min(0.24 * w, 0.37 * h) : Math.min(0.38 * w, 0.2 * h);
    const r1 = wide ? Math.min(0.12 * w, (horizon - 130) / 3.15) : Math.min(0.17 * w, 0.075 * h);
    const size = lerp(r0, r1, rise);
    const x = wide ? w * lerp(0.77, 0.81, rise) : w * lerp(0.6, 0.76, rise);
    const y = lerp(horizon + 2, wide ? 100 + r1 * 1.05 : horizon - r1 * 2.15, rise);
    drawMark(ctx, {
      x, y, size,
      form: clamp((p - 0.5) / 0.34),
      from: gradientAt([[0, '#f47c00'], [0.3, '#ff9d00'], [0.55, '#ffb800']], p),
      to: '#3581fa',
    });
    ctx.restore();

    if (calm) return;
    const out = span(p, 0.1, 0.32);
    hero.style.opacity = String(1 - out);
    hero.style.translate = `0 ${-60 * out}px`;
    hero.style.visibility = out === 1 ? 'hidden' : 'visible';
    const into = span(p, 0.66, 0.86);
    harmony.style.opacity = String(into);
    harmony.style.translate = `0 ${40 * (1 - into)}px`;
    harmony.style.visibility = into === 0 ? 'hidden' : 'visible';
  };

  const stage = scene(host, canvas, draw, calm ? 0 : null);

  const load = (i: number) => new Promise<void>((done) => {
    const img = new Image();
    img.onload = () => { images[i] = img; done(); };
    img.onerror = () => done();
    img.src = url(i);
  });

  load(0).then(async () => {
    stage.repaint();
    host.classList.add('drawn');
    if (calm) return;
    // Coarse pass first, so an early scroll already moves, then fill in between.
    const order = [8, 4, 2, 1].filter((s) => s >= step).flatMap((s) => Array.from({ length: FRAMES }, (_, i) => i).filter((i) => i % s === 0));
    const todo = [...new Set([...order, FRAMES - 1])].filter((i) => i !== 0);
    const worker = async () => { while (todo.length) { await load(todo.shift()!); if (host.getBoundingClientRect().bottom > 0) stage.repaint(); } };
    await Promise.all([worker(), worker(), worker(), worker()]);
  });
}
