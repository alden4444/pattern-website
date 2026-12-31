import '@fontsource/questrial/latin-400.css';
import './style.css';
import { board } from './board';
import { sunrise } from './sunrise';
import { sunset } from './sunset';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.toggle('calm', calm);

const find = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

sunrise(find('[data-sunrise]'), calm);
sunset(find('[data-sunset]'), calm);
board(find('[data-board]'), calm);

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

/* Two photographs respond to scroll: the Pathfinder window opens, the Connect tablet drifts slightly. */
const windowed = find('[data-window]');
const drift = find('[data-drift]');
const middle = (r: DOMRect) => (r.top + r.height / 2 - innerHeight / 2) / innerHeight;

let lastY = scrollY;
let queued = false;
const onScroll = () => {
  queued = false;
  const y = scrollY;
  const pastSunrise = calm ? y > 40 : sunriseHost.getBoundingClientRect().bottom < nav.offsetHeight + 40;
  const night = sunsetHost.getBoundingClientRect().bottom < innerHeight * 0.6;
  nav.classList.toggle('solid', pastSunrise);
  nav.classList.toggle('dark', night);
  if (Math.abs(y - lastY) > 6) {
    nav.classList.toggle('away', y > lastY && pastSunrise && !menu.classList.contains('open'));
    lastY = y;
  }
  if (calm) return;
  const w = windowed.getBoundingClientRect();
  if (w.bottom > 0 && w.top < innerHeight) {
    const open = Math.min(1, Math.max(0, w.top / (innerHeight * 0.8)));
    windowed.style.setProperty('--open', (0.35 + 0.65 * open).toFixed(3));
    windowed.style.setProperty('--pan', Math.min(1, Math.max(0, 0.5 - middle(w) / 2)).toFixed(3));
  }
  const d = drift.getBoundingClientRect();
  if (d.bottom > 0 && d.top < innerHeight) drift.style.setProperty('--drift', (middle(d) * 60).toFixed(1));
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

/* Newsletter: there is no mailing service behind this page, so it opens an email instead of pretending. */
const form = find<HTMLFormElement>('[data-newsletter]');
const email = form.querySelector('input')!;
const note = find('#email-note');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const ok = email.value.trim() !== '' && email.validity.valid;
  email.setAttribute('aria-invalid', String(!ok));
  if (!ok) {
    note.textContent = 'Enter an email address, like name@airline.com.';
    email.focus();
    return;
  }
  const body = `Please add ${email.value.trim()} to the Pattern newsletter.`;
  location.href = `mailto:adventure@patternlabs.ai?subject=${encodeURIComponent('Subscribe to our newsletter')}&body=${encodeURIComponent(body)}`;
  note.textContent = 'Your email app should open. Press send there to subscribe.';
});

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
