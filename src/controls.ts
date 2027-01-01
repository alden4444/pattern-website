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

/** Footer: taxiway tiles light up under the pointer and fade out behind it. */
export function footerLights(lights: HTMLElement) {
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
}
