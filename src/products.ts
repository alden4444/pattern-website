/** On wide screens the three products share one screen: names on the left, and scrolling or clicking brings each one forward. */
export function products(host: HTMLElement) {
  const items = [...host.querySelectorAll<HTMLElement>('.product')];
  const wide = matchMedia('(min-width: 861px)');
  let shown = -1;

  const range = () => host.offsetHeight - innerHeight;
  const topOf = (i: number) => host.getBoundingClientRect().top + scrollY + (range() * (i + 0.5)) / items.length;

  const show = (i: number) => {
    if (i === shown) return;
    shown = i;
    items.forEach((item, n) => {
      const on = i < 0 || n === i;
      item.classList.toggle('on', on);
      item.classList.toggle('past', i >= 0 && n < i);
      item.querySelectorAll<HTMLElement>('.product-more, .panel').forEach((x) => (x.inert = !on));
      if (!on) item.querySelector('details')!.open = false;
    });
  };
  const read = () => {
    if (!wide.matches) return show(-1);
    const at = -host.getBoundingClientRect().top / Math.max(1, range());
    show(Math.min(items.length - 1, Math.max(0, Math.floor(at * items.length))));
  };

  // Links to a product land on its step instead of the top of the section.
  document.addEventListener('click', (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const i = link ? items.findIndex((x) => `#${x.id}` === link.getAttribute('href')) : -1;
    if (i < 0 || !wide.matches) return;
    e.preventDefault();
    history.replaceState(null, '', `#${items[i].id}`);
    scrollTo({ top: topOf(i) });
  });

  addEventListener('scroll', read, { passive: true });
  addEventListener('resize', read);
  wide.addEventListener('change', read);
  read();
  const start = items.findIndex((x) => `#${x.id}` === location.hash);
  if (start >= 0 && wide.matches) scrollTo({ top: topOf(start), behavior: 'instant' });
}
