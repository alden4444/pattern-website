/**
 * The gate game. Each tile holds two quarter-circle tracks and turns by 90 degrees.
 * "Let Pattern do it" finds the route to the open gate that needs the fewest turns.
 */
const NS = 'http://www.w3.org/2000/svg';
const S = 100;
const ROWS = 5; // lanes across the direction of travel
const START = 2;
const GATES = [0, 2, 4];
const NAMES = ['Gate\u00a005', 'Gate\u00a006', 'Gate\u00a007'];
const DISCS = ['#5d9afb', '#86b3fc', '#1b62de', '#5d9afb', '#4a8efa', '#aecdfd'];

type Side = 'back' | 'fore' | 'up' | 'down';
type Step = { col: number; row: number; from: Side; to: Side };

const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, String(attrs[k]));
  parent?.append(n);
  return n;
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function board(host: HTMLElement, calm: boolean) {
  const field = host.querySelector<HTMLElement>('[data-field]')!;
  const status = host.querySelector<HTMLElement>('[data-status]')!;
  const solveButton = host.querySelector<HTMLButtonElement>('[data-solve]')!;
  const gateButton = host.querySelector<HTMLButtonElement>('[data-gate]')!;
  const phone = matchMedia('(max-width: 860px)');

  let cols = 10, tall = false, gate = 1, busy = false, run = 0;
  let turns: number[][] = []; // quarter turns per tile; even links back-up and fore-down, odd links fore-up and back-down
  let spins: SVGGElement[][] = [];
  let route!: SVGPathElement, cart!: SVGGElement, cursor!: SVGRectElement, gates: SVGGElement[] = [];
  let at = { col: 0, row: START };

  // Logic runs along (col) and across (row); phones travel downward, so the axes swap when drawing.
  const xy = (along: number, across: number): [number, number] => (tall ? [across, along] : [along, across]);

  const link = (odd: boolean, from: Side): Side =>
    odd ? { fore: 'up', up: 'fore', back: 'down', down: 'back' }[from] as Side
        : { back: 'up', up: 'back', fore: 'down', down: 'fore' }[from] as Side;

  function trace(): { steps: Step[]; end: number | null } {
    const steps: Step[] = [];
    let col = 0, row = START, from: Side = 'back';
    for (let guard = 0; guard < 400; guard++) {
      const to = link(turns[col][row] % 2 === 1, from);
      steps.push({ col, row, from, to });
      if (to === 'fore') { col++; from = 'back'; if (col === cols) return { steps, end: row }; }
      else if (to === 'back') { col--; from = 'fore'; if (col < 0) return { steps, end: null }; }
      else if (to === 'up') { row--; from = 'down'; if (row < 0) return { steps, end: null }; }
      else { row++; from = 'up'; if (row === ROWS) return { steps, end: null }; }
    }
    return { steps, end: null };
  }

  const mid = (s: Step, side: Side): [number, number] => {
    const c = 1 + s.col + 0.5, r = s.row + 0.5;
    return { back: xy(c - 0.5, r), fore: xy(c + 0.5, r), up: xy(c, r - 0.5), down: xy(c, r + 0.5) }[side];
  };

  function pathOf(steps: Step[], end: number | null) {
    const p = ([x, y]: [number, number]) => `${(x * S).toFixed(1)} ${(y * S).toFixed(1)}`;
    let d = `M${p(xy(0.55, START + 0.5))}L${p(xy(1, START + 0.5))}`;
    for (const s of steps) {
      const a = mid(s, s.from), b = mid(s, s.to);
      const cx = 1 + s.col + 0.5, cy = s.row + 0.5;
      const center = xy(cx, cy);
      const cross = (a[0] - center[0]) * (b[1] - center[1]) - (a[1] - center[1]) * (b[0] - center[0]);
      d += `A${S / 2} ${S / 2} 0 0 ${cross > 0 ? 0 : 1} ${p(b)}`;
    }
    if (end !== null) d += `L${p(xy(cols + 1.18, end + 0.5))}`;
    return d;
  }

  /** Cheapest way forward: every column moves the route up or down one lane. */
  function solve(goal: number) {
    type Plan = { cost: number; moves: number[] };
    let best = new Map<number, Plan>([[START, { cost: 0, moves: [] }]]);
    for (let c = 0; c < cols; c++) {
      const next = new Map<number, Plan>();
      for (const [r, plan] of best) for (const d of [-1, 1]) {
        const r2 = r + d;
        if (r2 < 0 || r2 >= ROWS) continue;
        const odd = d === 1;
        // Moving up a lane takes two even tiles, moving down takes two odd ones.
        const cost = plan.cost + Number((turns[c][r] % 2 === 1) !== odd) + Number((turns[c][r2] % 2 === 1) !== odd);
        const old = next.get(r2);
        if (!old || cost < old.cost) next.set(r2, { cost, moves: [...plan.moves, d] });
      }
      best = next;
    }
    return best.get(goal)!.moves;
  }

  const turn = (c: number, r: number, by = 1) => {
    turns[c][r] += by;
    spins[c][r].style.transform = `rotate(${turns[c][r] * 90}deg)`;
  };

  function cartTo(length: number) {
    const total = route.getTotalLength();
    const l = Math.min(length, total);
    const a = route.getPointAtLength(Math.max(0, l - 6)), b = route.getPointAtLength(Math.min(total, l + 6)), p = route.getPointAtLength(l);
    cart.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI})`);
  }

  let shown = 0;
  /** Redraw the yellow route, keeping the part that did not change and drawing the rest in. */
  function relight(ms: number, keep = 0) {
    const { steps, end } = trace();
    route.setAttribute('d', pathOf(steps, end));
    const total = route.getTotalLength();
    const id = ++run;
    const from = Math.min(keep, total);
    const t0 = performance.now();
    return new Promise<number | null>((done) => {
      const frame = (now: number) => {
        if (id !== run) return done(null);
        const k = calm || ms === 0 ? 1 : Math.min(1, (now - t0) / ms);
        shown = from + (total - from) * (1 - (1 - k) ** 3);
        route.setAttribute('stroke-dasharray', `${shown} ${total + 20}`);
        if (k < 1) requestAnimationFrame(frame); else done(end);
      };
      requestAnimationFrame(frame);
    });
  }

  async function drive() {
    busy = true;
    const total = route.getTotalLength();
    const ms = calm ? 0 : Math.min(3600, total * 1.9);
    const id = run, t0 = performance.now();
    await new Promise<void>((done) => {
      const frame = (now: number) => {
        if (id !== run) return done();
        const k = ms ? Math.min(1, (now - t0) / ms) : 1;
        cartTo(total * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2));
        if (k < 1) requestAnimationFrame(frame); else done();
      };
      requestAnimationFrame(frame);
    });
    busy = false;
    if (id !== run) return;
    status.textContent = `Bags delivered to ${NAMES[gate]}. Now try changing the gate.`;
    solveButton.disabled = false;
    gateButton.disabled = false;
  }

  const lengthTo = (c: number, r: number) => {
    const i = trace().steps.findIndex((s) => s.col === c && s.row === r);
    return i < 0 ? Infinity : S * 0.45 + i * ((Math.PI * S) / 4);
  };

  async function press(c: number, r: number) {
    if (busy) return;
    cartTo(0);
    const keep = Math.min(shown, lengthTo(c, r));
    turn(c, r);
    // Only redraw the route if this tile is on it, before or after the turn.
    const end = await relight(keep === Infinity || keep === shown ? 0 : 700, keep);
    if (end === GATES[gate]) { status.textContent = `That works. On the way to ${NAMES[gate]}.`; await drive(); }
  }

  async function autoSolve() {
    if (busy) return;
    busy = true; solveButton.disabled = true; gateButton.disabled = true;
    status.textContent = `Finding the way to ${NAMES[gate]}.`;
    cartTo(0);
    const moves = solve(GATES[gate]);
    let r = START, keep = Infinity;
    const flips: [number, number][] = [];
    moves.forEach((d, c) => {
      if ((turns[c][r] % 2 === 1) !== (d === 1)) flips.push([c, r]);
      r += d;
      if ((turns[c][r] % 2 === 1) !== (d === 1)) flips.push([c, r]);
    });
    for (const [c, r2] of flips) keep = Math.min(keep, lengthTo(c, r2));
    for (const [c, r2] of flips) { turn(c, r2); if (!calm) await wait(70); }
    await relight(1100, Math.min(keep, shown));
    status.textContent = `On the way to ${NAMES[gate]}.`;
    await drive();
    solveButton.disabled = false; gateButton.disabled = false;
  }

  async function changeGate() {
    if (busy) return;
    gate = (gate + (Math.random() < 0.5 ? 1 : 2)) % 3;
    gates.forEach((g, i) => g.classList.toggle('on', i === gate));
    cartTo(0);
    status.textContent = `Gate change. The bags now go to ${NAMES[gate]}.`;
  }

  function build() {
    run++; busy = false;
    tall = phone.matches;
    cols = tall ? 6 : 10;
    const long = (cols + 2) * S + (tall ? 50 : 0), across = ROWS * S;
    field.replaceChildren();
    const svg = el('svg', { viewBox: tall ? `0 0 ${across} ${long}` : `0 0 ${long} ${across}`, tabindex: 0, role: 'group', 'aria-label': 'Tarmac tiles. Use the arrow keys to move and Enter to turn a tile.' }, field);

    // Colour belongs to tile corners, so neighbouring pieces join into the logo's round shapes.
    const colour = (a: number, b: number) => DISCS[(a * 7 + b * 5 + a * b) % DISCS.length];
    turns = []; spins = [];
    for (let c = 0; c < cols; c++) { turns.push([]); spins.push([]); for (let r = 0; r < ROWS; r++) turns[c].push((c * 3 + r * r + c * r) % 2); }
    // Start one turn away from solved, so the first tap can win.
    let r = START;
    solve(GATES[1]).forEach((d, c) => { turns[c][r] = d === 1 ? 1 : 0; r += d; turns[c][r] = d === 1 ? 1 : 0; });
    const loose = trace().steps[Math.floor(cols * 1.3)];
    turns[loose.col][loose.row] ^= 1;

    for (let c = 0; c < cols; c++) for (let q = 0; q < ROWS; q++) {
      const [x, y] = xy(c + 1, q);
      const g = el('g', { class: 'turn', transform: `translate(${x * S} ${y * S})` }, svg);
      const spin = el('g', { class: 'spin' }, g);
      el('rect', { width: S, height: S, fill: 'transparent' }, spin);
      // Even: corners (0,0) and (1,1) joined.
      el('path', { d: `M0 0H${S / 2}A${S / 2} ${S / 2} 0 0 1 0 ${S / 2}z`, fill: colour(c, q) }, spin);
      el('path', { d: `M${S} ${S}H${S / 2}A${S / 2} ${S / 2} 0 0 1 ${S} ${S / 2}z`, fill: colour(c + 1, q + 1) }, spin);
      el('path', { class: 'track', d: `M${S / 2} 0A${S / 2} ${S / 2} 0 0 1 0 ${S / 2}M${S / 2} ${S}A${S / 2} ${S / 2} 0 0 1 ${S} ${S / 2}` }, spin);
      el('rect', { class: 'plate', width: S, height: S }, g);
      spin.style.transition = 'none';
      spin.style.transform = `rotate(${turns[c][q] * 90}deg)`;
      requestAnimationFrame(() => requestAnimationFrame(() => (spin.style.transition = '')));
      spins[c].push(spin);
      g.addEventListener('click', () => { at = { col: c, row: q }; place(); void press(c, q); });
    }

    route = el('path', { class: 'route', 'pointer-events': 'none' }, svg);
    cart = el('g', { 'pointer-events': 'none' }, svg);
    el('rect', { x: -34, y: -24, width: 68, height: 48, rx: 5, fill: '#fff' }, cart);
    ([[-27, -18, 20, 16, '#c9302c'], [-27, 2, 20, 16, '#1c1e22'], [-4, -18, 24, 16, '#5fb7a8'], [-4, 2, 24, 16, '#1b62de'], [25, -15, 5, 30, '#ffcb05']] as const)
      .forEach(([x, y, width, height, fill]) => el('rect', { x, y, width, height, rx: 2.5, fill }, cart));

    gates = GATES.map((lane, i) => {
      const [x, y] = xy(cols + 1.5, lane + 0.5);
      const g = el('g', { class: `gate${i === gate ? ' on' : ''}`, transform: `translate(${x * S} ${y * S})` }, svg);
      const plane = el('g', { transform: `${tall ? 'translate(0 -4) rotate(-90)' : 'translate(-8 -20) rotate(180)'} scale(${tall ? 0.76 : 0.6})`, fill: '#fff' }, g);
      el('path', { d: 'M56 0c0-6-10-9-20-9H14L-12-50h-13l12 41h-22l-11-15h-9l6 24-6 24h9l11-15h22l-12 41h13L14 9h22c10 0 20-3 20-9z' }, plane);
      const t = el('g', { transform: tall ? 'translate(-46 56)' : 'translate(-58 14)' }, g);
      el('path', { class: 'tag', d: 'M0 0H74A18 18 0 0 1 92 18V30H0z' }, t);
      el('text', { x: 9, y: 22 }, t).textContent = NAMES[i];
      return g;
    });

    cursor = el('rect', { class: 'cursor', width: S - 6, height: S - 6, 'pointer-events': 'none' }, svg);
    const place = () => { const [x, y] = xy(at.col + 1, at.row); cursor.setAttribute('x', String(x * S + 3)); cursor.setAttribute('y', String(y * S + 3)); };
    at = { col: loose.col, row: loose.row };
    place();
    svg.addEventListener('keydown', (e) => {
      const m: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
      if (m[e.key]) {
        const [dx, dy] = m[e.key], [dc, dr] = tall ? [dy, dx] : [dx, dy];
        at = { col: Math.min(cols - 1, Math.max(0, at.col + dc)), row: Math.min(ROWS - 1, Math.max(0, at.row + dr)) };
        place(); e.preventDefault();
      } else if (e.key === 'Enter' || e.key === ' ') { void press(at.col, at.row); e.preventDefault(); }
    });

    status.textContent = `Turn the tiles to get the bags to ${NAMES[gate]}.`;
    void relight(0);
    cartTo(0);
  }

  build();
  phone.addEventListener('change', build);
  solveButton.addEventListener('click', autoSolve);
  gateButton.addEventListener('click', changeGate);
}
