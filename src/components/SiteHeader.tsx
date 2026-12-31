import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { brandAssets, primaryCta, primaryNav } from '../data/patternContent';
import { ButtonLink } from './ButtonLink';

const DESKTOP_QUERY = '(min-width: 64rem)';

const linkTone = {
  product: 'text-ink',
  company: 'text-ink-muted hover:text-ink',
} as const;

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Close on Escape (returning focus to the toggle) and whenever the desktop layout takes over.
  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    };
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const onBreakpoint = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    desktop.addEventListener('change', onBreakpoint);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', onBreakpoint);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-surface">
      <div className="flex h-[72px] items-center justify-between gap-6 px-5 sm:px-10 lg:px-12">
        <div className="flex shrink-0 items-center lg:w-60">
          <a href={import.meta.env.BASE_URL} className="-m-1 inline-flex rounded-xs p-1">
            <img
              src={brandAssets.logo.src}
              alt={brandAssets.logo.alt}
              width={brandAssets.logo.width}
              height={brandAssets.logo.height}
              className="h-[26px] w-auto"
            />
          </a>
        </div>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-8">
            {primaryNav.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  className={`text-sm font-medium decoration-primary decoration-1 underline-offset-[7px] transition-colors duration-150 hover:underline ${linkTone[item.emphasis]}`}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden shrink-0 justify-end lg:flex lg:w-60">
          <ButtonLink href={primaryCta.href} size="sm">
            {primaryCta.label}
          </ButtonLink>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ButtonLink href={primaryCta.href} size="sm" className="max-sm:hidden">
            {primaryCta.label}
          </ButtonLink>
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
            className="-mr-2 inline-flex size-10 items-center justify-center rounded-xs text-ink transition-colors hover:bg-bg"
          >
            {menuOpen ? (
              <X aria-hidden="true" size={20} strokeWidth={1.5} />
            ) : (
              <Menu aria-hidden="true" size={20} strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        hidden={!menuOpen}
        className="absolute inset-x-0 top-full max-h-[calc(100dvh-73px)] overflow-y-auto border-b border-hairline bg-surface lg:hidden"
      >
        <nav aria-label="Primary">
          <ul>
            {primaryNav.map((item) => (
              <li key={item.label} className="border-t border-hairline first:border-t-0">
                <a
                  href={item.href}
                  onClick={closeMenu}
                  className={`block px-5 py-4 text-base font-medium sm:px-10 ${linkTone[item.emphasis]}`}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-hairline px-5 py-5 sm:px-10">
          <ButtonLink href={primaryCta.href} onClick={closeMenu} className="w-full">
            {primaryCta.label}
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
