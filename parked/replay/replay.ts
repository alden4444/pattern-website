import { clamp, lerp, mix, span } from './mark';
import skyline from './skyline.json';

/** Replay: drag the sun back across the sky and the ramp runs backward. */
export function replay(host: HTMLElement, calm: boolean) {
  const COUNT = 39, ROOF = 0.42;
  const canvas = host.querySelector('canvas')!, ctx = canvas.getContext('2d')!;
  const input = host.querySelector('input')!, clock = host.querySelector('b')!;
  const frames: HTMLImageElement[] = [];
  let raf = 0, touched = false;

  const paint = () => {
    const i = Math.round((Number(input.value) / 100) * (COUNT - 1));
    // Until every frame has arrived, show the nearest one that has.
    let img: HTMLImageElement | undefined;
    for (let d = 0; d < COUNT && !img; d++) img = [frames[i - d], frames[i + d]].find((f) => f?.complete && f.naturalWidth);
    if (!img) return;
    const w = canvas.width, h = canvas.height, s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    ctx.imageSmoothingQuality = 'high';
    // The camera rises through the video. Hold the roofline still, so the sun keeps a clear sky to cross.
    const iw = img.naturalWidth * s, ih = img.naturalHeight * s, roof = h * ROOF;
    const line = skyline.horizon[Math.min(skyline.horizon.length - 1, Math.round((frames.indexOf(img) / 4) * skyline.fps))] / 2160;
    ctx.fillStyle = '#e9ddd3';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, (w - iw) / 2, roof - line * ih, iw, ih);
    const veil = ctx.createLinearGradient(0, roof - h * 0.13, 0, roof - h * 0.05);
    veil.addColorStop(0, '#e9ddd3');
    veil.addColorStop(1, '#e9ddd300');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, w, roof);
  };
  const set = () => {
    const t = Number(input.value) / 100, noon = 1 - Math.abs(t - 0.5) * 2;
    host.style.setProperty('--t', String(t));
    host.style.setProperty('--y', String(25 * (1 - t) ** 2 - 4 * t * (1 - t) + 25 * t * t));
    host.style.setProperty('--sun', mix('#f47c00', '#ffb800', noon * 1.4));
    host.style.setProperty('--tint', mix(t < 0.5 ? '#c9d3f0' : '#f3b48e', '#ffffff', noon * 1.5));
    const minutes = Math.round((5 * 60 + t * 16 * 60) / 10) * 10, hour = Math.floor(minutes / 60);
    const time = `${hour % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
    clock.textContent = time;
    input.setAttribute('aria-valuetext', time);
    paint();
  };
  const load = () => {
    if (frames.length) return;
    // Last frame first, then the rest, so something shows straight away.
    for (let i = COUNT - 1; i >= 0; i--) {
      const img = new Image();
      img.onload = paint;
      img.src = `${import.meta.env.BASE_URL}media/replay/${String(i).padStart(2, '0')}.webp`;
      frames[i] = img;
    }
  };
  const stop = () => { touched = true; cancelAnimationFrame(raf); };
  input.addEventListener('pointerdown', stop);
  input.addEventListener('keydown', stop);
  input.addEventListener('input', set);
  new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    if (!r.width) return;
    canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
    paint();
  }).observe(canvas);
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '60% 0px' }).observe(host.closest('section')!);
  set();
  // The sun rewinds itself once, to show what it does.
  return () => {
    load();
    if (touched || calm) return;
    cancelAnimationFrame(raf);
    const t0 = performance.now() + 700;
    const tick = (now: number) => {
      const k = clamp((now - t0) / 2600);
      input.value = String(lerp(100, 28, span(k, 0, 1)));
      set();
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
}

