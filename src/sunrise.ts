import skyline from './skyline.json';
import { clamp, drawMark, follow, gradientAt, lerp, mix, span } from './mark';

/**
 * The opening. Pattern's ramp video plays by itself and the airport never moves. With the scroll a sun, built from
 * the same quarter-circles as the Pattern logo, rises from behind the roof. Once it is clear of it, it unfolds into the logo.
 */
const { fps, lines, horizon: HORIZON } = skyline;
const COLS = lines[0].length;
const UNIT = 2160; // skyline values are stored as rows of a 2160-row frame
// Share of the frame, from the left, taken up by the nearest plane's tail as the camera moves.
const tailAt = (t: number) => Math.min(0.113, 0.037 + 0.0088 * t);
const FADE = 1; // seconds of dissolve where the video loops

type Shot = { source: CanvasImageSource; time: number };

export function sunrise(host: HTMLElement, calm: boolean) {
  const refined = document.documentElement.classList.contains('refined');
  const canvas = host.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const layer = document.createElement('canvas');
  const layerCtx = layer.getContext('2d')!;
  const poster = host.querySelector<HTMLImageElement>('.stage-still')!;
  const videos = [...host.querySelectorAll('video')];

  let w = 0, h = 0, dpr = 1, p = calm ? 0 : -1, near = true, lead = 0, last = 0, stamp = '';

  const copy = host.querySelector<HTMLElement>('.hero-copy')!;
  const title = copy.querySelector('h1')!;
  const words = { top: 0, right: 0, bottom: 0, headline: 0, pad: 20 };

  const measure = () => {
    const r = canvas.getBoundingClientRect();
    w = r.width; h = r.height; dpr = Math.min(devicePixelRatio || 1, 2);
    for (const c of [canvas, layer]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    for (const c of [ctx, layerCtx]) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingQuality = 'high'; }
    // Measure the words themselves: the headline's boxes run the full width of the screen.
    const range = document.createRange(), text = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
    words.right = 0;
    while (text.nextNode()) {
      range.selectNodeContents(text.currentNode);
      for (const q of range.getClientRects()) words.right = Math.max(words.right, q.right - r.left);
    }
    words.top = copy.offsetTop + title.offsetTop;
    words.headline = title.offsetHeight;
    words.bottom = copy.offsetTop + copy.offsetHeight;
    words.pad = copy.offsetLeft;
    stamp = '';
  };

  const frameAt = (t: number) => Math.min(lines.length - 1, Math.max(0, Math.floor(t * fps)));
  const horizonAt = (t: number) => {
    const f = clamp(t * fps, 0, HORIZON.length - 1), i = Math.floor(f);
    return lerp(HORIZON[i], HORIZON[Math.min(HORIZON.length - 1, i + 1)], f - i) / UNIT;
  };

  const stage = () => {
    const wide = w > h;
    // The roofline sits just under the words and stays there, so nothing shifts with the scroll.
    const roof = clamp(words.bottom + 28, h * (wide ? 0.56 : 0.54), h * (wide ? 0.7 : 0.78));
    const ih = Math.max((w * 9) / 16, (h - roof) / 0.64);
    const iw = (ih * 16) / 9;
    return { wide, roof, ih, iw, left: clamp(w / 2 - iw * 0.57, w - iw, 0) };
  };

  /** Sky colour at a height, 0 at the top of the screen and 1 at the roof. Daytime blue warms toward the horizon to meet the video's own sky. */
  const skyAt = (y: number, day: number) => mix('#e9ddd3', gradientAt([[0, '#b9d4ff'], [0.5, '#e2edff'], [0.82, '#f6ebe0'], [1, '#f6ebe0']], clamp(y)), day);

  /** One video frame with the sky painted in behind the roof. */
  const paint = (c: CanvasRenderingContext2D, shot: Shot, s: ReturnType<typeof stage>) => {
    const left = s.left, ref = horizonAt(shot.time), top = s.roof - ref * s.ih, line = lines[frameAt(shot.time)];
    const day = span(p, 0.45, 0.85);
    c.globalAlpha = 1;
    c.fillStyle = skyAt(0, day);
    c.fillRect(0, 0, w, h);
    c.drawImage(shot.source, left, top, s.iw, s.ih);
    if (day > 0) {
      c.save();
      c.beginPath();
      c.moveTo(0, 0);
      for (let i = 0; i < COLS; i++) c.lineTo(left + (i / (COLS - 1)) * s.iw, s.roof + (line[i] / UNIT - ref) * s.ih);
      c.lineTo(w, 0);
      c.clip();
      const g = c.createLinearGradient(0, 0, 0, s.roof);
      for (const y of [0, 0.25, 0.5, 0.66]) g.addColorStop(y, skyAt(y, 1));
      g.addColorStop(0.92, skyAt(0.92, 1) + '00');
      c.globalAlpha = day;
      c.fillStyle = g;
      c.fillRect(0, 0, w, s.roof + 40);
      c.restore();
    }
    // The nearest tail is taller than the sky under the headline, so it melts into the haze on its way up.
    const edge = left + tailAt(shot.time) * s.iw;
    if (edge > 0) {
      const room = lerp(s.roof - words.top - words.headline, 0.125 * s.ih, span(p, 0.1, 0.3));
      const gone = Math.min(room, (ref - 0.004) * s.ih), solid = Math.min(gone - 0.05 * s.ih, Math.max(0.01, 0.15 - 0.074 * shot.time) * s.ih);
      const x1 = edge + 0.03 * s.iw, steps = 24;
      for (let i = 0; i < steps; i++) {
        // Thin columns at the edge, so the haze has no side.
        const from = i ? edge + ((i - 1) / (steps - 1)) * (x1 - edge) : 0, to = i ? edge + (i / (steps - 1)) * (x1 - edge) : edge;
        const haze = c.createLinearGradient(0, s.roof - gone, 0, s.roof - solid), side = 1 - span(i / steps, 0, 1);
        for (let j = 0; j <= 8; j++) {
          const alpha = Math.round(255 * side * (1 - span(j / 8, 0, 1)));
          haze.addColorStop(j / 8, skyAt(1 - lerp(gone, solid, j / 8) / s.roof, day) + alpha.toString(16).padStart(2, '0'));
        }
        c.fillStyle = haze;
        const x = Math.round(from * dpr) / dpr;
        c.fillRect(x, 0, Math.round(to * dpr) / dpr - x, s.roof - solid);
      }
    }
    // Clear sky behind the words, which always begins below the top edge of the video.
    const high = Math.min(0.215, ref - 0.004), low = Math.min(0.15, high - 0.055);
    const from = s.roof - s.ih * high, to = s.roof - s.ih * low;
    const veil = c.createLinearGradient(0, from, 0, to);
    veil.addColorStop(0, skyAt(from / s.roof, day));
    veil.addColorStop(1, skyAt(to / s.roof, day) + '00');
    c.fillStyle = veil;
    c.fillRect(0, from, w, to - from);
    const above = c.createLinearGradient(0, 0, 0, from);
    for (const y of [0, 0.25, 0.5, 0.75, 1]) above.addColorStop(y, skyAt((y * from) / s.roof, day));
    c.fillStyle = above;
    c.fillRect(0, 0, w, from + 1);
  };

  const draw = (a: Shot, b: Shot | null, k: number) => {
    const s = stage();
    paint(ctx, a, s);
    if (b && k > 0) {
      paint(layerCtx, b, s);
      ctx.globalAlpha = k;
      ctx.drawImage(layer, 0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    // The logo has its own patch of sky: between the bar and the roof, or beside the headline on a phone.
    const gap = h * 0.05;
    const full = s.wide ? Math.min(0.115 * w, (s.roof - gap - 92) / 3) : Math.max(12, Math.min((w - words.pad - words.right - 14) / 2, words.headline / 3));
    const top = s.wide ? 92 + (s.roof - gap - 92 - full * 3) / 2 : words.top + (words.headline - full * 3) / 2;
    const rise = calm ? 1 : span(p, 0, 0.34), form = calm ? 1 : clamp((p - 0.27) / 0.4);
    const size = lerp(s.wide ? full : Math.max(full, 0.12 * w), full, rise);
    const la = lines[frameAt(a.time)], ra = horizonAt(a.time);
    const lb = b ? lines[frameAt(b.time)] : la, rb = b ? horizonAt(b.time) : ra;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 0; i < COLS; i++) ctx.lineTo(s.left + (i / (COLS - 1)) * s.iw, s.roof + lerp(la[i] / UNIT - ra, lb[i] / UNIT - rb, b ? k : 0) * s.ih);
    ctx.lineTo(w, 0);
    ctx.clip();
    drawMark(ctx, {
      x: s.wide ? w * 0.81 : w - words.pad - lerp(size, full, rise),
      y: lerp(s.roof + size * 0.1, top + full, rise),
      size,
      form,
      from: refined ? '#eda94a' : gradientAt([[0, '#f47c00'], [0.3, '#ff9d00'], [0.6, '#ffb800'], [1, '#ffb800']], p),
      to: '#3581fa',
      base: '#f4f4f6',
    });
    ctx.restore();
    host.classList.add('drawn');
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
    if (left < FADE && b.paused) { b.currentTime = 0; play(b); }
    const blending = left < FADE && b.readyState >= 2;
    const now = `${p.toFixed(5)}|${ready ? a.currentTime : 'poster'}|${blending ? b.currentTime : ''}`;
    if (now === stamp) return;
    stamp = now;
    if (ready) draw({ source: a, time: a.currentTime }, blending ? { source: b, time: b.currentTime } : null, blending ? span(1 - left / FADE, 0, 0.92) : 0);
    else if (poster.complete && poster.naturalWidth) draw({ source: poster, time: 0 }, null, 0);
    else stamp = '';
    if (ready && (a.ended || left < 0.05) && blending) { a.pause(); lead = 1 - lead; }
  };


  measure();
  new ResizeObserver(measure).observe(canvas);
  void document.fonts.ready.then(measure);
  new IntersectionObserver(([e]) => {
    const was = near;
    near = e.isIntersecting;
    if (near) { if (!calm) play(videos[lead]); if (!was) requestAnimationFrame(tick); } else videos.forEach((v) => v.pause());
  }).observe(host);
  requestAnimationFrame(tick);

  if (calm) return;
  // Phones get the lighter file. Both players share it, so it only downloads once.
  const file = `${import.meta.env.BASE_URL}media/${innerWidth > 860 ? 'ramp' : 'ramp-small'}.mp4`;
  videos.forEach((v) => { v.src = file; v.muted = true; v.load(); });
  videos[0].addEventListener('canplay', () => { if (near) play(videos[lead]); }, { once: true });
}
