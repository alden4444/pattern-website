/** The five quarter-circles of the Pattern logo, drawn on canvas as a sun, a logo or a moon. */

type Corner = 0 | 1 | 2 | 3; // which corner is rounded: 0 top-left, 1 top-right, 2 bottom-right, 3 bottom-left
type Piece = { corner: Corner; tone: number; sun: [number, number]; logo: [number, number] };

// Positions are the piece's top-left, in tile units from the circle's center.
// As a sun the first four make a circle. The logo is the same four with two swapped, plus a fifth.
const PIECES: Piece[] = [
  { corner: 2, tone: 0.2, sun: [0, 0], logo: [-1, 1] },
  { corner: 2, tone: 0.6, sun: [0, 0], logo: [0, 0] },
  { corner: 1, tone: 0.8, sun: [0, -1], logo: [0, -1] },
  { corner: 0, tone: 0.4, sun: [-1, -1], logo: [-1, 0] },
  { corner: 3, tone: 1, sun: [-1, 0], logo: [-1, -1] },
];

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progress of t through [a, b], eased in and out. */
export const span = (t: number, a: number, b: number) => {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** Ease a scroll position toward its target. Based on time, so it moves the same on a 60 and a 120 Hz screen. */
export const follow = (at: number, target: number, ms: number, glide = 95) => {
  const next = target + (at - target) * Math.exp(-Math.min(ms, 50) / glide);
  return Math.abs(target - next) < 0.0003 ? target : next;
};

function quarter(ctx: CanvasRenderingContext2D, s: number, corner: Corner) {
  // Tile centered on the origin.
  ctx.save();
  ctx.rotate((corner * Math.PI) / 2);
  ctx.beginPath();
  ctx.moveTo(s / 2, s / 2);
  ctx.lineTo(-s / 2, s / 2);
  ctx.arc(s / 2, s / 2, s, Math.PI, Math.PI * 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export type MarkOptions = {
  x: number;
  y: number;
  size: number;
  /** 0 is a sun, 1 is the Pattern logo. */
  form: number;
  from: string;
  to: string;
  spin?: number;
  /** Solid color under the logo side, so its tints stay true on any sky. */
  base?: string;
};

export function drawMark(ctx: CanvasRenderingContext2D, o: MarkOptions) {
  PIECES.forEach((p, i) => {
    const start = [0.55, 0.12, 0, 0.36, 0.24][i];
    const move = span(o.form, start, start + 0.45);
    const turn = span(o.form, start, start + 0.45);
    const flip = Math.cos(turn * Math.PI); // the tile turns over: sun colour on one side, logo blue on the other
    const px = lerp(p.sun[0], p.logo[0], move) + 0.5;
    const py = lerp(p.sun[1], p.logo[1], move) + 0.5;
    const fade = i === 0 ? clamp(move * 3) : 1;
    ctx.save();
    // Hinge every piece on the shared center line, like a page turning, so the shape stays joined.
    ctx.translate(o.x, o.y + py * o.size);
    ctx.scale(Math.max(0.02, Math.abs(flip)), 1);
    ctx.translate(px * o.size, 0);
    if (o.spin) ctx.rotate(o.spin);
    const solid = flip <= 0 && o.base;
    ctx.globalAlpha *= solid ? fade : p.tone * fade;
    ctx.fillStyle = solid ? mix(solid, o.to, p.tone) : flip > 0 ? o.from : o.to;
    quarter(ctx, o.size, p.corner);
    ctx.restore();
  });
}

/** Mix two #rrggbb colours. */
export function mix(a: string, b: string, t: number) {
  const n = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  const c = [1, 3, 5].map((i) => Math.round(lerp(n(a, i), n(b, i), clamp(t))));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function gradientAt(stops: [number, string][], t: number) {
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  }
  return stops[stops.length - 1][1];
}
