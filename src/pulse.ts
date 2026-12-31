import { clamp, drawMark, lerp, mix, span } from './mark';
import skyline from './skyline.json';
import { scene } from './scene';
import { robot } from './sunset';

const svg = (host: HTMLElement, label: string, body: string) => {
  host.innerHTML = `<svg viewBox="0 0 835 804" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${label}">${body}</svg>`;
  return host.firstElementChild as SVGSVGElement;
};

/** Plan: the day's bags hour by hour, and the runners each hour needs. The shape is illustrative, so it carries no figures. */
export function plan(host: HTMLElement) {
  const bags = [22, 46, 88, 60, 36, 40, 74, 96, 62, 38, 34, 52, 92, 70, 44, 84, 40];
  const x0 = 105, step = 37.5, base = 560;
  const bars = bags.map((b, i) => {
    const h = b * 3.5, x = x0 + i * step, w = 27, peak = b > 80;
    const team = Array.from({ length: Math.max(1, Math.round(b / 24)) }, (_, n) => `<circle cx="${x + w / 2}" cy="${base + 34 + n * 25}" r="8" />`).join('');
    return `<g style="--i:${i}"><path class="bar${peak ? ' peak' : ''}" d="M${x} ${base}V${base - h}a${w} ${w} 0 0 1 ${w} ${w}V${base}z" /><g class="team">${team}</g></g>`;
  }).join('');
  const hours = ['5 AM', '9 AM', '1 PM', '5 PM', '9 PM'].map((t, i) => `<text x="${x0 + i * 4 * step + 13}" y="735" text-anchor="middle">${t}</text>`).join('');
  svg(host, 'Bags expected through the day, with the number of runners each hour needs', `
    <g class="key"><path class="bar peak" d="M462 98V72a26 26 0 0 1 26 26z" /><text x="498" y="97">Bags</text><circle cx="612" cy="86" r="9" /><text x="632" y="97">Runners</text></g>
    ${bars}<path class="floor" d="M90 ${base + 5}H760" />${hours}`);
  host.classList.add('ready');
  return () => { host.classList.remove('ready'); void host.offsetWidth; host.classList.add('ready'); };
}

type Point = [number, number];

/** Dispatch: pick a gate and the best placed runner is routed there. Change the gate on the way and the route changes too. */
export function dispatch(host: HTMLElement, calm: boolean) {
  const GATES = [215, 335, 455, 575, 695], GATE_Y = 262, ROAD = 372, LOW = 548, ROOM: Point = [455, 640];
  const plane = 'M0 -74C7 -74 10 -62 10 -48V-22L58 10V22L10 8V36L26 50V58L0 52L-26 58V50L-10 36V8L-58 22V10L-10 -22V-48C-10 -62 -7 -74 0 -74Z';
  const root = svg(host, 'A ramp seen from above', `
    <path class="road" d="M150 ${ROAD}H760M150 ${LOW}H760M${ROOM[0]} ${LOW}V${ROOM[1]}M215 ${ROAD}V${LOW}M695 ${ROAD}V${LOW}${GATES.map((x) => `M${x} ${GATE_Y}V${ROAD}`).join('')}" />
    <path class="room" d="M345 640H565V740H345z" /><path class="belt" d="M385 690H525" />
    <path class="route" />
    ${GATES.map((x, i) => `<g class="gate" role="button" tabindex="0" aria-label="Send the bag to gate ${i + 1}" transform="translate(${x} 178)"><rect x="-58" y="-90" width="116" height="180" /><path d="${plane}" transform="rotate(180)" /></g>`).join('')}
    <g class="runners">${[0, 1, 2].map(() => '<path d="M-19 -19H0a19 19 0 0 1 0 38H-19z" />').join('')}</g>`);
  root.setAttribute('role', 'group');
  const route = root.querySelector<SVGPathElement>('.route')!;
  const gates = [...root.querySelectorAll<SVGGElement>('.gate')];
  const marks = [...root.querySelectorAll<SVGPathElement>('.runners path')];
  const at: Point[] = [[215, 470], [640, ROAD], [620, LOW]];
  const heading = [90, 180, 0];
  let who = -1, loaded = false, raf = 0, touched = false, demo = false, timer = 0;

  const place = (i: number) => {
    marks[i].setAttribute('transform', `translate(${at[i][0]} ${at[i][1]}) rotate(${heading[i]})`);
    marks[i].setAttribute('class', i === who ? (loaded ? 'busy loaded' : 'busy') : '');
  };
  /** Right-angled path with rounded corners. */
  const draw = (pts: Point[]) => {
    const p = pts.filter((a, i) => !i || Math.hypot(a[0] - pts[i - 1][0], a[1] - pts[i - 1][1]) > 1);
    let d = `M${p[0]}`;
    for (let i = 1; i < p.length; i++) {
      const [a, b, c] = [p[i - 1], p[i], p[i + 1]];
      if (!c) { d += `L${b}`; break; }
      const r = Math.min(24, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, Math.hypot(c[0] - b[0], c[1] - b[1]) / 2);
      const to = (q: Point): Point => { const l = Math.hypot(q[0] - b[0], q[1] - b[1]); return [b[0] + ((q[0] - b[0]) / l) * r, b[1] + ((q[1] - b[1]) / l) * r]; };
      d += `L${to(a)}Q${b} ${to(c)}`;
    }
    route.setAttribute('d', d);
  };
  const drive = (pts: Point[], done: () => void) => {
    cancelAnimationFrame(raf);
    draw(pts);
    const i = who, total = route.getTotalLength(), t0 = performance.now(), time = Math.max(500, total * 3.6);
    const tick = (now: number) => {
      const k = calm ? 1 : clamp((now - t0) / time), e = k * k * (3 - 2 * k) * total;
      const p = route.getPointAtLength(e), q = route.getPointAtLength(Math.min(total, e + 2)), o = route.getPointAtLength(Math.max(0, Math.min(total, e + 2) - 4));
      at[i] = [p.x, p.y];
      heading[i] = (Math.atan2(q.y - o.y, q.x - o.x) * 180) / Math.PI;
      route.style.strokeDasharray = `${total} ${total}`;
      route.style.strokeDashoffset = String(-e);
      place(i);
      if (k < 1) raf = requestAnimationFrame(tick); else done();
    };
    raf = requestAnimationFrame(tick);
  };
  const deliver = (g: number) => {
    const [x, y] = at[who];
    drive([[x, y], ...(y > ROAD + 1 ? [[x, LOW] as Point, [GATES[g] < 455 ? 215 : 695, LOW] as Point, [GATES[g] < 455 ? 215 : 695, ROAD] as Point] : [[x, ROAD] as Point]), [GATES[g], ROAD], [GATES[g], GATE_Y + 26]], () => {
      loaded = false;
      const last = who;
      who = -1;
      place(last);
      route.setAttribute('d', '');
    });
  };
  const send = (g: number) => {
    gates.forEach((x, i) => x.classList.toggle('on', i === g));
    if (who >= 0 && loaded) return deliver(g);
    if (who < 0) {
      const cost = at.map(([x, y]) => Math.abs(x - ROOM[0]) + Math.abs(y - ROOM[1]));
      who = cost.indexOf(Math.min(...cost));
    }
    const [x, y] = at[who], side = x < 455 ? 215 : 695;
    const start: Point[] = y < ROAD - 1 || Math.abs(y - ROAD) < 1 ? [[x, y], [x, ROAD], [side, ROAD], [side, LOW]] : [[x, y], [x, LOW]];
    drive([...start, [ROOM[0], LOW], [ROOM[0], ROOM[1] - 22]], () => {
      loaded = true;
      at[who] = [ROOM[0], ROOM[1] - 22];
      deliver(gates.findIndex((q) => q.classList.contains('on')));
      if (demo && !touched) timer = window.setTimeout(() => send(4), 1000);
      demo = false;
    });
  };
  gates.forEach((gate, i) => {
    const pick = () => { touched = true; clearTimeout(timer); send(i); };
    gate.addEventListener('click', pick);
    gate.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });
  marks.forEach((_, i) => place(i));
  gates[1].classList.add('on');
  // One bag, and one gate change while it is on its way. After that it waits for the visitor.
  return () => {
    if (touched || who >= 0) return;
    demo = !calm;
    send(1);
  };
}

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

/** The same screen sends one job to a person and the next to a Pathfinder. */
export function handoff(host: HTMLElement, calm: boolean) {
  const steps = host.querySelectorAll('.step');
  scene(host, host.querySelector('canvas')!, (ctx, w, h, p) => {
    const wide = w > h, y = h * 0.74, cy = y + (h - y) * 0.5, u = wide ? Math.min(150, h * 0.17) : w * 0.19;
    const second = span(p, 0.44, 0.54);
    steps[0].classList.toggle('past', p > 0.44);
    steps[1].classList.toggle('lit', p > 0.44);

    const sky = ctx.createLinearGradient(0, 0, 0, y);
    sky.addColorStop(0, '#b9d4ff'); sky.addColorStop(0.7, '#e2edff'); sky.addColorStop(1, '#f1f0f0');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, y);
    const dx = w * (wide ? 0.8 : 0.7), dh = wide ? Math.min(h * 0.42, w * 0.27) : Math.min(h * 0.25, (y - (calm ? 404 : 318)) / 1.24), dw = dh * 0.78, dy = wide ? h * 0.36 : y - dh * 0.74;
    drawMark(ctx, { x: dx, y: dy, size: dh * 0.66, form: 0, from: '#ffb800', to: '#ffb800' });
    ctx.fillStyle = '#4a4f59'; ctx.fillRect(0, y, w, h - y);
    ctx.fillStyle = '#ffffff';
    const dash = wide ? 76 : 44;
    for (let x = 0; x < w; x += dash * 1.6) ctx.fillRect(x, cy, dash, 7);

    const px = lerp(-0.16 * w - u, w * (wide ? 0.76 : 0.79), span(p, 0.03, 0.4));
    const rx = lerp(-0.12 * w - u, w * (wide ? 0.4 : 0.21), span(p, 0.5, 0.84));

    // The job travels from the screen to whoever does it.
    const link = (x: number, on: number) => {
      if (on <= 0) return;
      const from = { x: dx - dw * 0.3, y: dy + dh * 0.58 }, to = { x, y: cy - u * 1.12 };
      ctx.fillStyle = '#1b62de';
      for (let i = 1; i < 12; i++) {
        const t = (i + ((p * 26) % 1)) / 12, q = 1 - t, mx = Math.min(from.x, to.x) - u * 0.1;
        ctx.globalAlpha = on * Math.sin(t * Math.PI);
        ctx.beginPath(); ctx.arc(q * q * from.x + 2 * q * t * mx + t * t * to.x, q * q * from.y + 2 * q * t * from.y + t * t * to.y, wide ? 5 : 3.5, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    link(px - u * 0.1, span(p, 0.1, 0.2) * (1 - span(p, 0.36, 0.44)));
    link(rx, span(p, 0.56, 0.66) * (1 - span(p, 0.82, 0.88)));

    screen(ctx, dx - dw / 2, dy - dh / 2, dw, dh, second, span(p, 0.36, 0.42), span(p, 0.82, 0.89));
    runner(ctx, px, cy, u);
    robot(ctx, rx, cy, u, 0);
  }, calm ? 1 : null);
}

/** Pulse on a tablet: a route, who has the job, and a tick when it is done. */
function screen(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, slide: number, doneA: number, doneB: number) {
  const box = (c: string, bx: number, by: number, bw: number, bh: number, r: number) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, r); ctx.fill(); };
  box('#1c1e22', x, y, w, h, w * 0.07);
  const m = w * 0.045, ix = x + m, iy = y + m, iw = w - 2 * m, ih = h - 2 * m;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, w * 0.035); ctx.clip();
  ctx.fillStyle = '#eef4ff'; ctx.fillRect(ix, iy, iw, ih);
  for (const k of [0, 1]) {
    const ox = ix + (k - slide) * iw, done = k ? doneB : doneA, X = (v: number) => ox + v * iw, Y = (v: number) => iy + v * ih;
    ctx.strokeStyle = '#d7e6fe'; ctx.lineWidth = iw * 0.075; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(X(0.08), Y(0.14)); ctx.lineTo(X(0.92), Y(0.14)); ctx.moveTo(X(0.08), Y(0.38)); ctx.lineTo(X(0.92), Y(0.38)); ctx.moveTo(X(0.24), Y(0.05)); ctx.lineTo(X(0.24), Y(0.56)); ctx.moveTo(X(0.74), Y(0.05)); ctx.lineTo(X(0.74), Y(0.56)); ctx.stroke();
    ctx.strokeStyle = '#3581fa'; ctx.lineWidth = iw * 0.03;
    ctx.beginPath(); ctx.moveTo(X(0.24), Y(0.54)); ctx.lineTo(X(0.24), Y(0.38)); ctx.lineTo(X(0.74), Y(0.38)); ctx.lineTo(X(0.74), Y(0.16)); ctx.stroke();
    for (const [a, b] of [[0.24, 0.54], [0.5, 0.38], [0.74, 0.15]]) { ctx.fillStyle = '#ffcb05'; ctx.beginPath(); ctx.arc(X(a), Y(b), iw * 0.042, 0, 7); ctx.fill(); }
    box('#1b62de', X(0.06), Y(0.65), iw * 0.88, ih * 0.29, iw * 0.05);
    const cx = X(0.24), cy = Y(0.795), r = iw * 0.1;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    if (k) drawMark(ctx, { x: cx, y: cy - r * 0.18, size: r * 0.38, form: 1, from: '#3581fa', to: '#3581fa' });
    else {
      ctx.fillStyle = '#1b62de';
      ctx.beginPath(); ctx.arc(cx, cy - r * 0.28, r * 0.3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy + r * 0.62, r * 0.55, Math.PI, 0); ctx.fill();
    }
    box('#ffffff', X(0.42), Y(0.745), iw * 0.3, ih * 0.026, 9);
    box('rgba(255,255,255,.55)', X(0.42), Y(0.815), iw * 0.2, ih * 0.026, 9);
    if (done > 0) {
      const s = iw * 0.075 * done;
      ctx.fillStyle = '#ffcb05'; ctx.beginPath(); ctx.arc(X(0.83), cy, s, 0, 7); ctx.fill();
      ctx.strokeStyle = '#1c1e22'; ctx.lineWidth = s * 0.26;
      ctx.beginPath(); ctx.moveTo(X(0.83) - s * 0.45, cy + s * 0.02); ctx.lineTo(X(0.83) - s * 0.1, cy + s * 0.36); ctx.lineTo(X(0.83) + s * 0.48, cy - s * 0.34); ctx.stroke();
    }
  }
  ctx.restore();
}

/** A ramp worker driving a tug, pulling a cart of bags. */
function runner(ctx: CanvasRenderingContext2D, x: number, base: number, u: number) {
  ctx.save();
  ctx.translate(x - u * 0.6, base - u * 0.92);
  const box = (c: string, bx: number, by: number, bw: number, bh: number, r = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(bx * u, by * u, bw * u, bh * u, r * u); ctx.fill(); };
  const disc = (c: string, cx: number, cy: number, r: number) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx * u, cy * u, r * u, 0, 7); ctx.fill(); };
  // Cart
  box('#c9302c', -0.88, 0.42, 0.3, 0.22, 0.03); box('#5fb7a8', -0.56, 0.36, 0.26, 0.28, 0.03); box('#3581fa', -0.28, 0.45, 0.2, 0.19, 0.03); box('#e9b9d8', -0.8, 0.24, 0.27, 0.17, 0.03);
  box('#ffffff', -0.96, 0.64, 0.94, 0.1, 0.02); box('#1c1e22', -0.02, 0.7, 0.2, 0.035);
  // Driver
  ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = u * 0.09; ctx.lineCap = 'round';
  box('#1c1e22', 0.36, 0.44, 0.34, 0.13, 0.05);
  box('#ffcb05', 0.33, 0.13, 0.23, 0.36, 0.08); box('#ffffff', 0.33, 0.29, 0.23, 0.045);
  ctx.strokeStyle = '#ffcb05'; ctx.lineWidth = u * 0.075; ctx.beginPath(); ctx.moveTo(u * 0.47, u * 0.21); ctx.lineTo(u * 0.62, u * 0.35); ctx.lineTo(u * 0.75, u * 0.32); ctx.stroke();
  disc('#a86f4c', 0.46, 0.02, 0.095);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(u * 0.46, u * -0.01, u * 0.11, Math.PI, 0); ctx.fill(); box('#ffffff', 0.46, -0.03, 0.17, 0.03, 0.015);
  // Tug
  ctx.strokeStyle = '#1c1e22'; ctx.lineWidth = u * 0.03; ctx.beginPath(); ctx.moveTo(u * 0.72, u * 0.26); ctx.lineTo(u * 0.84, u * 0.5); ctx.stroke();
  ctx.fillStyle = '#3581fa'; ctx.beginPath(); ctx.moveTo(u * 0.16, u * 0.86); ctx.lineTo(u * 0.16, u * 0.38); ctx.lineTo(u * 0.3, u * 0.38); ctx.lineTo(u * 0.3, u * 0.56); ctx.lineTo(u * 0.74, u * 0.56); ctx.lineTo(u * 0.74, u * 0.46); ctx.lineTo(u * 0.9, u * 0.46); ctx.arc(u * 0.9, u * 0.76, u * 0.3, -Math.PI / 2, 0); ctx.lineTo(u * 1.2, u * 0.86); ctx.fill();
  box('#ffcb05', 0.16, 0.74, 1.04, 0.035);
  for (const cx of [-0.76, -0.22, 0.38, 0.98]) disc('#0d0f14', cx, 0.87, cx < 0 ? 0.075 : 0.1);
  ctx.restore();
}
