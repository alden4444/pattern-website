import { clamp } from './mark';

type Hooks = Record<string, (() => void) | undefined>;

/**
 * Pulse and its four parts share one screen: one row of tabs, with the words and the picture always in the same place.
 * On wide screens scrolling moves through the tabs too.
 */
export function products(host: HTMLElement, onShow: Hooks) {
  const items = [...host.querySelectorAll<HTMLElement>('.product')];
  const tabs = host.querySelector<HTMLElement>('[data-tabs]')!;
  const wide = matchMedia('(min-width: 861px)');
  let shown = -1, seen = false;

  const buttons = items.map((item, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = item.querySelector('.module-name')!.textContent;
    b.addEventListener('click', () => {
      if (wide.matches) return go(i);
      show(i);
      b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    return b;
  });
  tabs.replaceChildren(...buttons);

  const range = () => host.offsetHeight - innerHeight;
  const topOf = (i: number) => host.getBoundingClientRect().top + scrollY + (range() * (i + 0.5)) / items.length;

  const show = (i: number) => {
    if (i === shown) return;
    shown = i;
    items.forEach((item, n) => {
      const on = n === i;
      item.classList.toggle('on', on);
      item.classList.toggle('past', n < i);
      buttons[n].setAttribute('aria-pressed', String(on));
      item.querySelectorAll<HTMLElement>('.product-more, .panel').forEach((x) => (x.inert = !on));
      const more = item.querySelector('details');
      if (!on && more) more.open = false;
    });
    if (seen) onShow[items[i].id]?.();
  };
  const read = () => {
    if (!wide.matches) return;
    const at = -host.getBoundingClientRect().top / Math.max(1, range());
    show(clamp(Math.floor(at * items.length), 0, items.length - 1));
  };
  const go = (i: number, behavior?: ScrollBehavior) => {
    if (wide.matches) return scrollTo({ top: topOf(i), behavior });
    show(i);
    tabs.scrollIntoView({ block: 'start', behavior });
  };

  // Links to a part land on its step instead of the top of the section.
  document.addEventListener('click', (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const i = link ? items.findIndex((x) => `#${x.id}` === link.getAttribute('href')) : -1;
    if (i < 0) return;
    e.preventDefault();
    history.replaceState(null, '', `#${items[i].id}`);
    go(i);
  });

  addEventListener('scroll', read, { passive: true });
  addEventListener('resize', read);
  wide.addEventListener('change', read);
  show(0);
  read();
  // Each part plays its short demonstration only once it can be seen.
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    seen = true;
    onShow[items[shown].id]?.();
  }, { rootMargin: '-35% 0px' }).observe(tabs.parentElement!);
  const start = items.findIndex((x) => `#${x.id}` === location.hash);
  if (start < 0) return;
  go(start, 'instant');
  // The browser makes its own jump to the link once the page has loaded. Settle on the right step after it.
  addEventListener('load', () => setTimeout(() => go(start, 'instant')), { once: true });
}
