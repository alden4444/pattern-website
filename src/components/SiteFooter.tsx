import { brandAssets, company, footerGroups, socialLinks } from '../data/patternContent';

const linkClasses = 'transition-colors duration-150 hover:text-ink motion-reduce:transition-none';

export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-surface">
      <div className="lg:flex">
        <div className="flex flex-col justify-between gap-8 border-b border-hairline px-5 py-10 sm:px-10 lg:w-[289px] lg:shrink-0 lg:border-r lg:border-b-0 lg:py-12 lg:pr-8 lg:pl-12">
          <img
            src={brandAssets.logo.src}
            alt={brandAssets.logo.alt}
            width={brandAssets.logo.width}
            height={brandAssets.logo.height}
            loading="lazy"
            className="h-6 w-auto self-start"
          />
          <address className="flex flex-col gap-1 text-xs leading-[1.5] text-ink-muted not-italic">
            <span>{company.addressLine1}</span>
            <span>{company.addressLine2}</span>
            <a href={company.emailHref} className={`self-start ${linkClasses}`}>
              {company.email}
            </a>
          </address>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-10 px-5 py-10 sm:px-10 lg:px-16 lg:py-12">
          <div className="grid grid-cols-2 gap-10 sm:flex sm:gap-20">
            {footerGroups.map((group, index) => (
              <nav
                key={group.id}
                aria-labelledby={group.id}
                className={index === footerGroups.length - 1 ? 'col-span-2 sm:col-span-1' : ''}
              >
                <p id={group.id} className="text-xs font-semibold text-ink">
                  {group.title}
                </p>
                <ul className="mt-3 flex flex-col gap-3 text-sm text-ink-muted">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <a href={link.href} className={linkClasses}>
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          <div className="flex flex-col-reverse gap-4 border-t border-hairline pt-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
            <p>{company.copyright}</p>
            <ul className="flex gap-6" aria-label="Social">
              {socialLinks.map((link) => (
                <li key={link.label}>
                  <a href={link.href} className={linkClasses}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
