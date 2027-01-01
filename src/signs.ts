import { clamp, drawMark, lerp, span } from './mark';
import { scene } from './scene';

/* Pulse told in airfield signs instead of screens: what each part is for, not how it works. */

const INK = '#1c1e22', WHITE = '#ffffff', DEEP = '#1b62de', RUNWAY = '#ffcb05';

const svg = (host: HTMLElement, label: string, body: string) => {
  host.innerHTML = `<svg viewBox="0 0 835 804" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${label}">${body}</svg>`;
  return host.firstElementChild as SVGSVGElement;
};
const replay = (host: HTMLElement) => () => { host.classList.remove('ready'); void host.offsetWidth; host.classList.add('ready'); };

/** Plan: a day built from the logo's tiles, with its busiest hour picked out. Illustrative, so it carries no figures. */
export function plan(host: HTMLElement) {
  const DAY = [2, 5, 3, 4, 8, 5, 3, 6], S = 84, BASE = 740, PEAK = Math.max(...DAY);
  svg(host, 'The shape of a day, with its busiest hour picked out', DAY.map((count, i) => {
    const x = 81 + i * S, top = BASE - count * S;
    const tone = (j: number) => `t${count === PEAK ? 'p' : (i * 2 + j) % 3}`;
    const tiles = Array.from({ length: count - 1 }, (_, j) => `<rect class="${tone(j)}" x="${x}" y="${BASE - (j + 1) * S}" width="${S + 0.5}" height="${S + 0.5}" />`).join('');
    const cap = i % 2 ? `M${x} ${top + S}A${S} ${S} 0 0 1 ${x + S} ${top}V${top + S}z` : `M${x} ${top}A${S} ${S} 0 0 1 ${x + S} ${top + S}H${x}z`;
    return `<g class="hour" style="--i:${i}">${tiles}<path class="${tone(count - 1)}" d="${cap}" /></g>`;
  }).join(''));
  host.classList.add('ready');
  return replay(host);
}

/** Connect: turn here. */
export function connect(host: HTMLElement) {
  const way = 'M270 804V470A150 150 0 0 1 420 320H';
  svg(host, 'A road that turns into an arrow', `<path class="way" pathLength="1" d="${way}530" /><path class="head" d="M515 140L725 320L515 500z" /><path class="centre" d="${way}600" />`);
  host.classList.add('ready');
  return replay(host);
}

type Point = [number, number];

/** Dispatch: one bag. Pick a plane and it goes there, even when it was already on its way to another. */
export function dispatch(host: HTMLElement, calm: boolean) {
  const GATES = [137, 277, 417, 557, 697], ROAD = 440, END = 330;
  const plane = 'M0 -74C7 -74 10 -62 10 -48V-22L58 10V22L10 8V36L26 50V58L0 52L-26 58V50L-10 36V8L-58 22V10L-10 -22V-48C-10 -62 -7 -74 0 -74Z';
  const root = svg(host, 'Send the bag to a plane', `
    <path class="road" d="M137 ${ROAD}H697M417 ${ROAD}V830${GATES.map((x) => `M${x} 290V${ROAD}`).join('')}" />
    <path class="route" />
    ${GATES.map((x, i) => `<g class="gate" role="button" tabindex="0" aria-label="Send the bag to plane ${i + 1}" transform="translate(${x} 200)"><rect x="-68" y="-96" width="136" height="186" /><path d="${plane}" transform="rotate(180)" /></g>`).join('')}
    <path class="bag" fill-rule="evenodd" d="M-60 -42H-34V-76H34V-42H60V42H-60zM-18 -42H18V-60H-18z" />`);
  root.setAttribute('role', 'group');
  const route = root.querySelector<SVGPathElement>('.route')!, bag = root.querySelector<SVGPathElement>('.bag')!;
  const gates = [...root.querySelectorAll<SVGGElement>('.gate')];
  let at: Point = [417, 682], raf = 0, touched = false, played = false;

  const place = () => bag.setAttribute('transform', `translate(${at}) scale(${lerp(0.62, 1, clamp((at[1] - ROAD) / 240))})`);
  const send = (g: number) => {
    gates.forEach((x, i) => x.classList.toggle('on', i === g));
    const pts: Point[] = [at];
    if (at[0] !== GATES[g]) pts.push([at[0], ROAD], [GATES[g], ROAD]);
    pts.push([GATES[g], END]);
    // Right-angled, with rounded corners.
    const p = pts.filter((a, i) => !i || Math.hypot(a[0] - pts[i - 1][0], a[1] - pts[i - 1][1]) > 1);
    let d = `M${p[0]}`;
    for (let i = 1; i < p.length; i++) {
      const [a, b, c] = [p[i - 1], p[i], p[i + 1]];
      if (!c) { d += `L${b}`; break; }
      const r = Math.min(30, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, Math.hypot(c[0] - b[0], c[1] - b[1]) / 2);
      const to = (q: Point): Point => { const l = Math.hypot(q[0] - b[0], q[1] - b[1]); return [b[0] + ((q[0] - b[0]) / l) * r, b[1] + ((q[1] - b[1]) / l) * r]; };
      d += `L${to(a)}Q${b} ${to(c)}`;
    }
    route.setAttribute('d', d);
    cancelAnimationFrame(raf);
    const total = route.getTotalLength(), t0 = performance.now(), time = Math.max(300, total * 3);
    const tick = (now: number) => {
      const k = calm ? 1 : clamp((now - t0) / time), e = k * k * (3 - 2 * k) * total, q = route.getPointAtLength(e);
      at = k < 1 ? [q.x, q.y] : [GATES[g], END];
      route.style.strokeDasharray = `${total} ${total}`;
      route.style.strokeDashoffset = String(-e);
      place();
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  gates.forEach((gate, i) => {
    const pick = () => { touched = true; send(i); };
    gate.addEventListener('click', pick);
    gate.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });
  place();
  gates[1].classList.add('on');
  // One bag, and one change of plane while it is on its way. After that it waits for the visitor.
  return () => {
    if (touched || played) return;
    played = true;
    send(calm ? 3 : 1);
    if (!calm) setTimeout(() => { if (!touched) send(3); }, 1150);
  };
}

/** One airfield sign sends the first job to a person and the next to a Pathfinder. */
export function handoff(host: HTMLElement, calm: boolean) {
  const steps = host.querySelectorAll('.step');
  scene(host, host.querySelector('canvas')!, (ctx, w, h, p) => {
    const wide = w > h, y = h * 0.74, cy = y + (h - y) * 0.5, u = wide ? Math.min(150, h * 0.17) : w * 0.19;
    const robots = p > 0.44, done = robots ? span(p, 0.82, 0.89) : span(p, 0.36, 0.42);
    steps[0].classList.toggle('past', robots);
    steps[1].classList.toggle('lit', robots);

    const sky = ctx.createLinearGradient(0, 0, 0, y);
    sky.addColorStop(0, '#b9d4ff'); sky.addColorStop(0.7, '#e2edff'); sky.addColorStop(1, '#f1f0f0');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, y);
    ctx.fillStyle = RUNWAY; ctx.fillRect(0, y, w, h - y);
    ctx.fillStyle = INK;
    const dash = wide ? 76 : 44;
    for (let x = 0; x < w; x += dash * 1.6) ctx.fillRect(x, cy + u * 0.14, dash, wide ? 6 : 4);

    const sh = wide ? Math.min(h * 0.23, w * 0.145) : Math.min(h * 0.139, w * 0.3), dx = w * (wide ? 0.79 : 0.68), dy = wide ? h * 0.36 : y - sh * 1.2;
    sign(ctx, dx, dy, sh, y, robots, done);

    const px = lerp(-0.16 * w - u, w * (wide ? 0.84 : 0.79), span(p, 0.03, 0.4));
    const rx = lerp(-0.12 * w - u, w * (wide ? 0.54 : 0.21), span(p, 0.44, 0.84));
    // The job travels from the sign to whoever does it.
    const on = robots ? span(p, 0.52, 0.62) * (1 - span(p, 0.82, 0.88)) : span(p, 0.1, 0.2) * (1 - span(p, 0.36, 0.44));
    if (on > 0) {
      const x = robots ? rx : px, from = dy + sh / 2 + 14, to = cy - u * 1.16;
      ctx.fillStyle = DEEP;
      for (let i = 1; i < 12; i++) {
        const t = (i + ((p * 26) % 1)) / 12, q = 1 - t;
        ctx.globalAlpha = on * Math.sin(t * Math.PI);
        ctx.beginPath(); ctx.arc((1 - t * t) * dx + t * t * x, q * q * from + (1 - q * q) * to, wide ? 5 : 3.5, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    runner(ctx, px, cy, u);
    robot(ctx, rx, cy, u);
  }, calm ? 1 : null);
}

/** Black with a yellow border, like the signs beside a runway: who has the job, then a tick when it is done. */
function sign(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, ground: number, robots: boolean, done: number) {
  const w = h * 1.9, l = x - w / 2, t = y - h / 2, who = l + w * 0.28, ax = l + w * 0.72, a = h * 0.24;
  ctx.fillStyle = INK;
  for (const k of [0.16, 0.84]) ctx.fillRect(l + w * k - h * 0.03, t + h, h * 0.06, ground + 8 - t - h);
  ctx.fillRect(l, t, w, h);
  ctx.strokeStyle = ctx.fillStyle = RUNWAY;
  ctx.lineWidth = h * 0.03; ctx.strokeRect(l + h * 0.07, t + h * 0.07, w - h * 0.14, h * 0.86);
  if (robots) drawMark(ctx, { x: who, y: y - h * 0.1, size: h * 0.2, form: 1, from: RUNWAY, to: RUNWAY });
  else {
    ctx.beginPath(); ctx.arc(who, y - h * 0.16, h * 0.11, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(who, y + h * 0.18, h * 0.2, Math.PI, 0); ctx.lineTo(who + h * 0.2, y + h * 0.28); ctx.lineTo(who - h * 0.2, y + h * 0.28); ctx.fill();
  }
  ctx.lineWidth = h * 0.1;
  ctx.beginPath();
  if (done < 0.5) {
    ctx.moveTo(ax, y - a); ctx.lineTo(ax, y + a * 0.8);
    ctx.moveTo(ax - a * 0.8, y + a * 0.1); ctx.lineTo(ax, y + a * 0.9); ctx.lineTo(ax + a * 0.8, y + a * 0.1);
  } else { ctx.moveTo(ax - a, y); ctx.lineTo(ax - a * 0.25, y + a * 0.75); ctx.lineTo(ax + a * 1.05, y - a * 0.75); }
  ctx.stroke();
}

/** Boxes and wheels in units of the vehicle's size. */
const brush = (ctx: CanvasRenderingContext2D, u: number) => ({
  box: (c: string, x: number, y: number, w: number, h: number, r = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x * u, y * u, w * u, h * u, r * u); ctx.fill(); },
  wheels: (...at: number[]) => at.forEach((x) => [[INK, 0.1], [RUNWAY, 0.035]].forEach(([c, r]) => { ctx.fillStyle = c as string; ctx.beginPath(); ctx.arc(x * u, 0.87 * u, (r as number) * u, 0, 7); ctx.fill(); })),
});

/** A ramp worker driving a tug, pulling a cart of bags. */
function runner(ctx: CanvasRenderingContext2D, x: number, base: number, u: number) {
  ctx.save();
  ctx.translate(x - u * 0.6, base - u * 0.92);
  const { box, wheels } = brush(ctx, u);
  box(DEEP, -0.88, 0.42, 0.3, 0.22); box(WHITE, -0.56, 0.36, 0.26, 0.28); box(DEEP, -0.28, 0.45, 0.2, 0.19); box(WHITE, -0.8, 0.24, 0.27, 0.18);
  box(INK, -0.96, 0.64, 0.94, 0.12); box(INK, -0.02, 0.7, 0.2, 0.035);
  box(INK, 0.34, 0.14, 0.21, 0.42, 0.08); box(INK, 0.36, 0.44, 0.34, 0.13, 0.05); box(WHITE, 0.34, 0.3, 0.21, 0.045);
  ctx.strokeStyle = INK;
  ctx.lineWidth = u * 0.067; ctx.beginPath(); ctx.moveTo(u * 0.467, u * 0.213); ctx.lineTo(u * 0.613, u * 0.353); ctx.lineTo(u * 0.747, u * 0.32); ctx.stroke();
  ctx.lineWidth = u * 0.027; ctx.beginPath(); ctx.moveTo(u * 0.72, u * 0.26); ctx.lineTo(u * 0.84, u * 0.5); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(u * 0.45, u * 0.007, u * 0.1, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(u * 0.16, u * 0.86); ctx.lineTo(u * 0.16, u * 0.38); ctx.lineTo(u * 0.3, u * 0.38); ctx.lineTo(u * 0.3, u * 0.56); ctx.lineTo(u * 0.74, u * 0.56); ctx.lineTo(u * 0.74, u * 0.46); ctx.lineTo(u * 0.9, u * 0.46); ctx.arc(u * 0.9, u * 0.76, u * 0.3, -Math.PI / 2, 0); ctx.lineTo(u * 1.2, u * 0.86); ctx.fill();
  wheels(-0.76, -0.22, 0.38, 0.98);
  ctx.restore();
}

/** A Pathfinder, loaded. */
function robot(ctx: CanvasRenderingContext2D, x: number, base: number, u: number) {
  ctx.save();
  ctx.translate(x - u * 0.6, base - u * 0.92);
  const { box, wheels } = brush(ctx, u);
  box(INK, 0.04, 0, 1.12, 0.7);
  drawMark(ctx, { x: u * 0.32, y: u * 0.27, size: u * 0.13, form: 1, from: WHITE, to: WHITE });
  box(WHITE, 0.62, 0.07, 0.47, 0.57);
  box(DEEP, 0.65, 0.44, 0.21, 0.2); box(INK, 0.88, 0.48, 0.18, 0.16); box(INK, 0.65, 0.28, 0.16, 0.14); box(DEEP, 0.83, 0.3, 0.23, 0.16);
  box(INK, 0, 0.67, 1.2, 0.2);
  wheels(0.26, 0.92);
  ctx.restore();
}
