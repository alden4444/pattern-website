import '@fontsource/questrial/latin-400.css';
import './style.css';
import { footerLights, menuBar, slider } from './controls';
import { products } from './products';
import { connect, dispatch, handoff, plan } from './pulse';
import { handoffRefined } from './ramp-scene';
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
// Option 2 is this same page with quieter drawings and details: <html class="refined">.
(root.classList.contains('refined') ? handoffRefined : handoff)(find('[data-handoff]'), calm);
products(find('[data-products]'), {
  plan: plan(find('[data-plan]')),
  dispatch: dispatch(find('[data-dispatch]'), calm),
  connect: connect(find('[data-connect]'), calm),
});

/* Navigation: clear over the sunrise, then hides on the way down and returns on the way up. */
const nav = find('[data-nav]');
const menuButton = find<HTMLButtonElement>('.menu-button');
const menu = find('#menu');
const sunriseHost = find('[data-sunrise]');
const sunsetHost = find('[data-sunset]');

const isOpen = menuBar(nav, menuButton, menu);

let lastY = scrollY;
let queued = false;
const onScroll = () => {
  queued = false;
  const y = scrollY;
  const pastSunrise = calm ? y > 40 : sunriseHost.getBoundingClientRect().bottom < innerHeight - 8;
  const night = sunsetHost.getBoundingClientRect().bottom < innerHeight * 0.6;
  // On arrival there is only the headline. The bar and the rest of the words come in with the first scroll.
  root.classList.toggle('moved', y > innerHeight * 0.08 || isOpen());
  root.classList.toggle('risen', y > innerHeight * (innerWidth > innerHeight ? 0.4 : 0.34));
  nav.classList.toggle('solid', pastSunrise);
  nav.classList.toggle('dark', night);
  if (Math.abs(y - lastY) > 6) {
    nav.classList.toggle('away', y > lastY && pastSunrise && !isOpen());
    lastY = y;
  }
};
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
onScroll();

slider(find('[data-views]'));

footerLights(find('[data-lights]'));
