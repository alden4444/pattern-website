import { clamp, drawMark, lerp, span } from './mark';
import { scene } from './scene';
import { robot } from './sunset';

const svg = (host: HTMLElement, label: string, body: string) => {
  host.innerHTML = `<svg viewBox="0 0 835 804" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${label}">${body}</svg>`;
  return host.firstElementChild as SVGSVGElement;
};

/** Plan: the day's bags, and right under them the runners those hours need. The shape is illustrative, so it carries no figures. */
export function plan(host: HTMLElement) {
  const bags = [26, 74, 48, 34, 96, 52, 40, 78, 30];
  const x0 = 208, step = 65, w = 42, base = 520;
  const bars = bags.map((b, i) => {
    const h = b * 4, x = x0 + i * step, c = x + w / 2;
    const team = Array.from({ length: Math.max(1, Math.round(b / 24)) }, (_, n) => `<path d="M${c - 6} ${base + 34 + n * 38}a6 6 0 1 1 12 0a6 6 0 1 1 -12 0M${c - 12} ${base + 55 + n * 38}a12 12 0 0 1 24 0z" />`).join('');
    return `<g class="${b > 90 ? 'peak' : ''}" style="--i:${i}"><path class="bar" d="M${x} ${base}V${base - h}a${w} ${w} 0 0 1 ${w} ${w}V${base}z" /><g class="team">${team}</g></g>`;
  }).join('');
  const hours = ['5 AM', '9 AM', '1 PM', '5 PM', '9 PM'].map((t, i) => `<text x="${x0 + i * 2 * step + w / 2}" y="752" text-anchor="middle">${t}</text>`).join('');
  svg(host, 'Bags expected through the day, with the number of runners those hours need', `
    <text x="48" y="${base - 14}">Bags</text><text x="48" y="${base + 52}">Runners</text>
    ${bars}<path class="floor" d="M48 ${base + 5}H780" />${hours}`);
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
    <text x="455" y="780" text-anchor="middle">Bag room</text>
    <g class="runners key"><path d="M-19 -19H0a19 19 0 0 1 0 38H-19z" transform="translate(112 690)" /><path class="loaded" d="M-19 -19H0a19 19 0 0 1 0 38H-19z" transform="translate(620 690)" /></g><text x="144" y="699">Runner</text><text x="652" y="699">With bag</text>
    <path class="route" />
    ${GATES.map((x, i) => `<g class="gate" role="button" tabindex="0" aria-label="Send the bag to gate ${i + 1}" transform="translate(${x} 178)"><rect x="-58" y="-90" width="116" height="180" /><path d="${plane}" transform="rotate(180)" /><text y="-94" text-anchor="middle">Gate ${i + 1}</text></g>`).join('')}
    <g class="runners">${[0, 1, 2].map(() => '<path d="M-19 -19H0a19 19 0 0 1 0 38H-19z" />').join('')}</g>`);
  root.setAttribute('role', 'group');
  const route = root.querySelector<SVGPathElement>('.route')!;
  const gates = [...root.querySelectorAll<SVGGElement>('.gate')];
  const marks = [...root.querySelectorAll<SVGPathElement>('.runners:not(.key) path')];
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

/** Connect: bags pass behind a handset, and the screen reads each tag and shows where the bag goes. Tap for the next bag. */
export function connect(host: HTMLElement, calm: boolean) {
  const GAP = 330, GATES = [2, 4, 1];
  const SHAPES = [
    { w: 176, h: 206, fill: '#1b62de', rib: '#3581fa' },
    { w: 204, h: 158, fill: '#86b3fc', rib: '#5d9afb' },
    { w: 164, h: 190, fill: '#0b1736', rib: '#33466e' },
  ];
  // Bag n sits n places behind the one on screen, so the row can slide three places and start again unseen.
  const row = (seen: boolean) => Array.from({ length: 10 }, (_, i) => {
    const n = i - 3, b = SHAPES[((n % 3) + 3) % 3], x = 417 - n * GAP, l = x - b.w / 2, t = 470 - b.h;
    const shape = `<path d="M${x - 30} ${t}v-20h60v20" fill="none" stroke="${seen ? '#0b1736' : '#86b3fc'}" stroke-width="9" stroke-linejoin="round" /><path d="M${l} 470V${t}H${l + b.w - 64}a64 64 0 0 1 64 64V470z" fill="${seen ? b.fill : '#86b3fc'}" />`;
    const bars = [[-21, 4], [-14, 2], [-9, 6], [0, 3], [6, 2], [11, 5], [19, 3]].map(([a, c]) => `M${x + a} 356h${c}v60h-${c}z`).join('');
    return shape + (seen ? `<path d="M${l + 18} ${t + 30}V448M${l + b.w - 18} ${t + 72}V448" stroke="${b.rib}" stroke-width="7" stroke-linecap="round" /><path d="M${x - 31} 342h62v88h-62z" fill="#fff" /><path d="${bars}" fill="#0b1736" />` : '');
  }).join('');
  const root = svg(host, 'Scan the next bag', `
    <defs><clipPath id="connect-screen"><rect x="281" y="106" width="272" height="592" rx="38" /></clipPath></defs>
    <g class="bags">${row(false)}</g><path d="M-900 470H1735V504H-900z" fill="#5d9afb" />
    <rect x="267" y="92" width="300" height="620" rx="52" fill="#0b1736" />
    <g clip-path="url(#connect-screen)">
      <path d="M281 106H553V698H281z" fill="#eef4ff" /><g class="bags">${row(true)}</g>
      <path d="M281 470H553V504H281z" fill="#aecdfd" /><path d="M281 532H553V698H281z" fill="#1b62de" />
      <g class="result"><path d="M0 -74C7 -74 10 -62 10 -48V-22L58 10V22L10 8V36L26 50V58L0 52L-26 58V50L-10 36V8L-58 22V10L-10 -22V-48C-10 -62 -7 -74 0 -74Z" transform="translate(330 615) scale(.42)" fill="#fff" /><text x="366" y="625">Gate 2</text></g>
      <g class="tick"><circle r="23" fill="#ffcb05" /><path d="M-10 1l7 8 14 -17" fill="none" stroke="#0b1736" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" /></g>
    </g>
    <g class="frame"><path d="M365 354V324H395M439 324H469V354M469 418V448H439M395 448H365V418" /><path class="beam" d="M373 386H461" /></g>
    <rect x="377" y="132" width="80" height="16" rx="8" fill="#0b1736" />`);
  root.setAttribute('role', 'button');
  root.setAttribute('tabindex', '0');
  const part = (s: string) => root.querySelector<SVGElement>(s)!;
  const bags = root.querySelectorAll('.bags'), result = part('.result'), label = part('.result text'), tick = part('.tick'), frame = part('.frame'), beam = part('.beam');
  let at = 0, raf = 0, left = 0, played = false;

  /** k runs from 0 to 1 for one bag: it slides in, the beam reads the tag, then the answer appears. */
  const draw = (k: number) => {
    const slide = span(k, 0, 0.42), read = span(k, 0.44, 0.74), x = (at + slide) * GAP;
    bags.forEach((g) => g.setAttribute('transform', `translate(${x} 0)`));
    label.textContent = `Gate ${GATES[(at + (k > 0.6 ? 1 : 0)) % 3]}`;
    result.style.opacity = String(k > 0.6 ? span(k, 0.74, 0.84) : 1 - span(k, 0, 0.12));
    const pop = k > 0.6 ? span(k, 0.8, 0.94) : 1 - span(k, 0, 0.12);
    tick.setAttribute('transform', `translate(506 615) scale(${pop})`);
    const grip = 1 + 0.14 * (span(k, 0, 0.2) - span(k, 0.36, 0.48));
    frame.setAttribute('transform', `translate(417 386) scale(${grip}) translate(-417 -386)`);
    beam.setAttribute('transform', `translate(0 ${Math.sin(read * Math.PI * 2) * 48})`);
    beam.style.opacity = String(read > 0 && read < 1 ? 1 : 0);
  };
  const next = () => {
    const t0 = performance.now();
    const step = (now: number) => {
      const k = calm ? 1 : clamp((now - t0) / 2100);
      draw(k);
      if (k < 1) { raf = requestAnimationFrame(step); return; }
      at = (at + 1) % 3;
      draw(0);
      raf = 0;
      if (--left > 0) next();
    };
    raf = requestAnimationFrame(step);
  };
  const tap = () => { if (raf) left = Math.min(left + 1, 2); else { left = 1; next(); } };
  root.addEventListener('click', tap);
  root.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });
  draw(0);
  // Two bags when the panel first opens. After that it waits for the visitor.
  return () => {
    if (played || calm) return;
    played = true;
    // Let the panel finish opening first.
    raf = window.setTimeout(() => { left = Math.max(left, 2); next(); }, 600);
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
    const dx = w * (wide ? 0.8 : 0.7), dh = wide ? Math.min(h * 0.42, w * 0.27) : Math.min(h * 0.25, (y - (106 + w * 0.686 + (calm ? 96 : 0))) / 1.24), dw = dh * 0.78, dy = wide ? h * 0.36 : y - dh * 0.74;
    drawMark(ctx, { x: dx, y: dy, size: dh * 0.66, form: 0, from: '#ffb800', to: '#ffb800' });
    ctx.fillStyle = '#4a4f59'; ctx.fillRect(0, y, w, h - y);
    ctx.fillStyle = '#ffffff';
    const dash = wide ? 76 : 44;
    for (let x = 0; x < w; x += dash * 1.6) ctx.fillRect(x, cy, dash, 7);

    const px = lerp(-0.16 * w - u, w * (wide ? 0.76 : 0.79), span(p, 0.03, 0.4));
    const rx = lerp(-0.12 * w - u, w * (wide ? 0.4 : 0.21), span(p, 0.44, 0.84));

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
    link(rx, span(p, 0.52, 0.62) * (1 - span(p, 0.82, 0.88)));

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
