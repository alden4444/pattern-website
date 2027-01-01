/** The two controls both versions of the site share: the phone menu and the photo-to-data slider. */

export function menuBar(nav: HTMLElement, button: HTMLElement, menu: HTMLElement) {
  const isOpen = () => menu.classList.contains('open');
  const set = (open: boolean) => {
    menu.classList.toggle('open', open);
    nav.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Close' : 'Menu';
  };
  button.addEventListener('click', () => set(!isOpen()));
  menu.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { set(false); button.focus(); } });
  return isOpen;
}

export function slider(views: HTMLElement) {
  const range = views.querySelector('input')!;
  const set = () => {
    views.style.setProperty('--x', range.value);
    range.setAttribute('aria-valuetext', `${100 - Number(range.value)}% live data`);
  };
  range.addEventListener('input', set);
  set();
}
