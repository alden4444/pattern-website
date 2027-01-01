import '@fontsource/questrial/latin-400.css';
import './style.css';
import './option3.css';
import { footerLights, menuBar, slider } from './controls';
import { clamp, follow } from './mark';
import { opening } from './opening';
import { plan } from './pulse';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.toggle('calm', calm);
const find = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

opening(find('[data-opening]'), calm);
slider(find('[data-views]'));
footerLights(find('[data-lights]'));

/* The day's bags grow when the chart comes into view. */
const chart = find('[data-plan]');
const grow = plan(chart);
chart.classList.remove('ready');
new IntersectionObserver(([e], self) => { if (e.isIntersecting) { grow(); self.disconnect(); } }, { threshold: 0.35 }).observe(chart);

const nav = find('[data-nav]');
const isOpen = menuBar(nav, find('.menu-button'), find('#menu'));
const dark = find('[data-dark]'), line = find('[data-line]');
const dashes = [...line.querySelectorAll<HTMLElement>('.dashes span')];
const steps = [...line.querySelectorAll('.steps p')];

/* The line fills smoothly from left to right with the scroll. */
let at = calm ? 1 : 0, last = 0, running = false;
const paint = (now: number) => {
  const r = line.getBoundingClientRect();
  const target = calm ? 1 : clamp((innerHeight * 0.75 - r.top) / (r.height * 0.9));
  at = follow(at, target, last ? now - last : 16);
  last = now;
  const shown = dashes.filter((d) => d.offsetWidth);
  shown.forEach((d, i) => d.style.setProperty('--fill', String(clamp(at * shown.length - i))));
  steps.forEach((s, i) => s.classList.toggle('on', at > [0.05, 0.5][i]));
  running = at !== target;
  if (running) requestAnimationFrame(paint);
};

let lastY = scrollY, queued = false;
const onScroll = () => {
  queued = false;
  const y = scrollY;
  nav.classList.toggle('solid', y > 40);
  nav.classList.toggle('dark', dark.getBoundingClientRect().top < 84);
  // The bar steps aside while the video opens, and whenever the visitor is reading downward.
  if (Math.abs(y - lastY) > 6) {
    nav.classList.toggle('away', y > lastY && y > 40 && !isOpen());
    lastY = y;
  }
  if (!running) { running = true; last = 0; requestAnimationFrame(paint); }
};
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
onScroll();
