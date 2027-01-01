import '@fontsource/questrial/latin-400.css';
import './style.css';
import { products } from './products';
import { connect, dispatch, handoff, plan } from './signs';
import { stories } from './stories';
import { sunrise } from './sunrise';
import { sunset } from './sunset';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.toggle('calm', calm);

const find = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

sunrise(find('[data-sunrise]'), calm);
sunset(find('[data-sunset]'), calm);
stories(find('[data-stories]'));
handoff(find('[data-handoff]'), calm);
products(find('[data-products]'), {
  plan: plan(find('[data-plan]')),
  dispatch: dispatch(find('[data-dispatch]'), calm),
  connect: connect(find('[data-connect]')),
});

/* Navigation: clear over the sunrise, then hides on the way down and returns on the way up. */
const nav = find('[data-nav]');
const menuButton = find<HTMLButtonElement>('.menu-button');
const menu = find('#menu');
const sunriseHost = find('[data-sunrise]');
const sunsetHost = find('[data-sunset]');

const setMenu = (open: boolean) => {
  menu.classList.toggle('open', open);
  nav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.textContent = open ? 'Close' : 'Menu';
};
menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) setMenu(false); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuButton.focus(); }
});

let lastY = scrollY;
let queued = false;
const onScroll = () => {
  queued = false;
  const y = scrollY;
  const pastSunrise = calm ? y > 40 : sunriseHost.getBoundingClientRect().bottom < innerHeight - 8;
  const night = sunsetHost.getBoundingClientRect().bottom < innerHeight * 0.6;
  // On arrival there is only the logo and the headline. The menu and the rest of the words come in with the first scroll.
  root.classList.toggle('moved', y > innerHeight * 0.08 || menu.classList.contains('open'));
  root.classList.toggle('risen', y > innerHeight * (innerWidth > innerHeight ? 0.4 : 0.12));
  nav.classList.toggle('solid', pastSunrise);
  nav.classList.toggle('dark', night);
  if (Math.abs(y - lastY) > 6) {
    nav.classList.toggle('away', y > lastY && pastSunrise && !menu.classList.contains('open'));
    lastY = y;
  }
};
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
onScroll();

/* Day and data views */
const views = find('[data-views]');
const range = views.querySelector('input')!;
const setView = () => {
  views.style.setProperty('--x', range.value);
  range.setAttribute('aria-valuetext', `${100 - Number(range.value)}% live data`);
};
range.addEventListener('input', setView);
setView();

/* Footer: taxiway tiles light up under the pointer and fade out behind it. */
const lights = find('[data-lights]');
const GLOW = ['#3581fa', '#5d9afb', '#86b3fc', '#aecdfd', '#ffcb05'];
const RADII = ['100% 0 0 0', '0 100% 0 0', '0 0 100% 0', '0 0 0 100%'];
const layLights = () => {
  const cols = innerWidth > 860 ? 16 : 8;
  if (lights.childElementCount === cols * 2) return;
  lights.style.setProperty('--cols', String(cols));
  lights.replaceChildren(...Array.from({ length: cols * 2 }, (_, i) => {
    const tile = document.createElement('span');
    tile.className = 'lamp';
    tile.style.borderRadius = RADII[(i * 3 + Math.floor(i / cols)) % 4];
    tile.style.setProperty('--glow', GLOW[(i * 7) % GLOW.length]);
    return tile;
  }));
};
layLights();
addEventListener('resize', layLights);
const glow = (e: PointerEvent) => {
  const tile = document.elementFromPoint(e.clientX, e.clientY);
  if (!(tile instanceof HTMLElement) || !tile.classList.contains('lamp') || tile.classList.contains('on')) return;
  tile.classList.add('on');
  tile.style.rotate = `${(parseInt(tile.style.rotate) || 0) + 90}deg`;
  setTimeout(() => tile.classList.remove('on'), 500);
};
lights.addEventListener('pointermove', glow);
lights.addEventListener('pointerdown', glow);
