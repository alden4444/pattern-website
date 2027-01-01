import '@fontsource/questrial/latin-400.css';
import './style.css';
import './option3.css';
import { footerLights, menuBar, slider } from './controls';
import { clamp, span } from './mark';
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
const dashes = [...line.querySelectorAll('.dashes span')].filter((d) => d instanceof HTMLElement);
const steps = [...line.querySelectorAll('.steps p')];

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
  const r = line.getBoundingClientRect();
  const p = calm ? 1 : span(clamp((innerHeight * 0.75 - r.top) / (r.height * 0.9)), 0, 1);
  const shown = dashes.filter((d) => d.offsetWidth);
  shown.forEach((d, i) => d.classList.toggle('on', (i + 0.5) / shown.length < p));
  steps.forEach((s, i) => s.classList.toggle('on', p > [0.05, 0.5][i]));
};
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
onScroll();
