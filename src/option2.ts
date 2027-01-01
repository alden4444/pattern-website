import '@fontsource/questrial/latin-400.css';
import './style.css';
import './option2.css';
import { footerLights, menuBar, slider } from './controls';
import { opening } from './opening';
import { plan } from './pulse';
import { handoff } from './ramp-scene';
import { zoom } from './zoom';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.toggle('calm', calm);
const find = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

opening(find('[data-opening]'), calm);
slider(find('[data-views]'));
handoff(find('[data-handoff]'), calm);
zoom(find('[data-zoom]'), calm);
footerLights(find('[data-lights]'));

/* The day's bags grow when the chart comes into view. */
const chart = find('[data-plan]');
const grow = plan(chart);
chart.classList.remove('ready');
new IntersectionObserver(([e], self) => { if (e.isIntersecting) { grow(); self.disconnect(); } }, { threshold: 0.35 }).observe(chart);

const nav = find('[data-nav]');
const isOpen = menuBar(nav, find('.menu-button'), find('#menu'));
const zoomHost = find('[data-zoom]');

let lastY = scrollY, queued = false;
const onScroll = () => {
  queued = false;
  const y = scrollY;
  nav.classList.toggle('solid', y > 40);
  const z = zoomHost.getBoundingClientRect();
  nav.classList.toggle('dark', calm ? z.top < 84 : z.top < (innerHeight - z.height) * 0.45);
  // The bar steps aside while the video opens, and whenever the visitor is reading downward.
  if (Math.abs(y - lastY) > 6) {
    nav.classList.toggle('away', y > lastY && y > 40 && !isOpen());
    lastY = y;
  }
};
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
onScroll();
