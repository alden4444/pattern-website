import { clamp, follow, lerp, span } from './mark';

/**
 * The opening of the more serious option. Pattern's ramp video plays inside the logo.
 * Scrolling opens the logo until the video fills the screen.
 */
type Corner = 0 | 1 | 2 | 3; // 0 top-left, 1 top-right, 2 bottom-right, 3 bottom-left
// Each tile keeps its own logo color. The lighter the tile, the more of the video shows through it.
const TILES: { at: [number, number]; corner: Corner; color: string; cover: number }[] = [
  { at: [-1, -1.5], corner: 3, color: '#3581fa', cover: 1 },
  { at: [0, -1.5], corner: 1, color: '#5d9afb', cover: 0.92 },
  { at: [0, -0.5], corner: 2, color: '#86b3fc', cover: 0.66 },
  { at: [-1, -0.5], corner: 0, color: '#aecdfd', cover: 0.5 },
  { at: [-1, 0.5], corner: 2, color: '#d7e6fe', cover: 0.55 },
];
const FADE = 1; // seconds of dissolve where the video loops

export function opening(host: HTMLElement, calm: boolean) {
  const canvas = host.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const still = host.querySelector<HTMLImageElement>('.opening-still')!;
  const words = host.querySelector<HTMLElement>('[data-words]')!;
  const button = host.querySelector<HTMLButtonElement>('[data-pause]')!;
  const videos = [...host.querySelectorAll('video')];
  let w = 0, h = 0, textEnd = 0, p = -1, near = true, paused = calm, lead = 0, last = 0, stamp = '';

  const measure = () => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    textEnd = words.offsetTop + words.offsetHeight;
    stamp = '';
  };

  const draw = (a: CanvasImageSource, b: CanvasImageSource | null, k: number) => {
    const wide = w > 860, open = span(p, 0, 0.85);
    const u0 = wide ? Math.min((h - 190) / 3, w * 0.165) : Math.max(48, Math.min((h - textEnd - 56) / 3, w * 0.3));
    const u = u0 * Math.pow(Math.hypot(w, h) / 2 / 0.44 / u0, open);
    const pad = wide ? Math.min(72, w * 0.042) : 20;
    const x = lerp(wide ? w - pad - u0 * 1.05 : w - pad - u0, w / 2, open);
    // Level with the middle of the words beside it.
    const y = lerp(wide ? h / 2 + 44 : h - 24 - u0 * 1.5, h / 2, open);
    const iw = Math.max(w, (h * 16) / 9), ih = (iw * 9) / 16;
    // On a phone the picture starts lower, so the robots sit inside the logo.
    const drop = wide ? 0 : (y - h * 0.5) * (1 - span(p, 0, 0.6));
    const il = (w - iw) * (wide ? 0.6 : 0.75), it = (h - ih) / 2 + drop;
    const tint = 1 - span(p, 0.02, 0.5);
    ctx.clearRect(0, 0, w, h);
    for (const t of TILES) {
      const L = Math.floor(x + t.at[0] * u), T = Math.floor(y + t.at[1] * u), s = Math.ceil(u);
      if (L > w || T > h || L + s < 0 || T + s < 0) continue;
      const r = [0, 0, 0, 0];
      r[t.corner] = s;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(L, T, s, s, r);
      ctx.clip();
      ctx.fillStyle = '#e9ddd3';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(a, il, it, iw, ih);
      if (b && k > 0) { ctx.globalAlpha = k; ctx.drawImage(b, il, it, iw, ih); }
      ctx.globalAlpha = t.cover * tint;
      ctx.fillStyle = t.color;
      ctx.fillRect(L, T, s, s);
      ctx.restore();
    }
    const gone = span(p, 0.06, 0.24);
    words.style.opacity = String(1 - gone);
    words.style.visibility = gone > 0.99 ? 'hidden' : '';
  };

  const play = (v: HTMLVideoElement) => { void v.play().catch(() => {}); };
  const tick = (time: number) => {
    if (!near) return;
    requestAnimationFrame(tick);
    const r = host.getBoundingClientRect();
    const target = calm ? 0 : clamp(-r.top / Math.max(1, r.height - h));
    p = p < 0 ? target : follow(p, target, time - last);
    last = time;
    const a = videos[lead], b = videos[1 - lead];
    const ready = !calm && a.readyState >= 2 && a.currentTime > 0;
    const left = ready ? a.duration - a.currentTime : Infinity;
    if (left < FADE && b.paused && !paused) { b.currentTime = 0; play(b); }
    const blending = left < FADE && b.readyState >= 2;
    const now = `${p.toFixed(5)}|${ready ? a.currentTime : 'still'}|${blending ? b.currentTime : ''}`;
    if (now === stamp) return;
    stamp = now;
    if (ready) draw(a, blending ? b : null, blending ? span(1 - left / FADE, 0, 0.92) : 0);
    else if (still.complete && still.naturalWidth) draw(still, null, 0);
    else stamp = '';
    if (ready && blending && (a.ended || left < 0.05)) { a.pause(); lead = 1 - lead; }
  };

  button.addEventListener('click', () => {
    paused = !paused;
    button.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
    button.classList.toggle('stopped', paused);
    if (paused) videos.forEach((v) => v.pause()); else play(videos[lead]);
  });

  measure();
  new ResizeObserver(measure).observe(canvas);
  void document.fonts.ready.then(measure);
  new IntersectionObserver(([e]) => {
    const was = near;
    near = e.isIntersecting;
    if (near) { if (!paused) play(videos[lead]); if (!was) requestAnimationFrame(tick); } else videos.forEach((v) => v.pause());
  }).observe(host);
  requestAnimationFrame(tick);

  if (calm) return;
  const file = `${import.meta.env.BASE_URL}media/${innerWidth > 860 ? 'ramp' : 'ramp-small'}.mp4`;
  videos.forEach((v) => { v.src = file; v.muted = true; v.load(); });
  videos[0].addEventListener('canplay', () => { if (near && !paused) play(videos[lead]); }, { once: true });
}
