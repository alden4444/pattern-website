import { company, hero, primaryCta } from '../data/patternContent';
import { ButtonLink } from './ButtonLink';
import { HeroBackdrop } from './HeroBackdrop';
import { HeroShowcase } from './HeroShowcase';

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      <HeroBackdrop />

      <div className="lg:flex">
        <div className="hidden lg:flex lg:w-[289px] lg:shrink-0 lg:flex-col lg:justify-end lg:border-r lg:border-hairline lg:pt-14 lg:pr-8 lg:pb-12 lg:pl-12">
          <address className="text-xs leading-[1.5] text-ink-muted not-italic">
            {company.addressLine1}
            <br />
            {company.addressLine2}
          </address>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-10 px-5 pt-12 pb-12 sm:px-10 sm:pt-14 lg:px-16">
          <div className="flex max-w-[780px] flex-col gap-5">
            <h1
              id="hero-title"
              className="hero-rise hero-rise-1 font-display text-[clamp(2.75rem,1.55rem+3.7vw,4.25rem)] leading-[1.04] tracking-display text-balance text-ink"
            >
              {hero.title}
            </h1>
            <p className="hero-rise hero-rise-2 max-w-[640px] text-base leading-[1.55] text-pretty text-ink-muted sm:text-[1.1875rem]">
              {hero.description}
            </p>
          </div>

          <div className="hero-rise hero-rise-3 flex flex-wrap items-center gap-3">
            <ButtonLink href={primaryCta.href}>{primaryCta.label}</ButtonLink>
            <ButtonLink href={hero.secondaryCta.href} variant="secondary">
              {hero.secondaryCta.label}
            </ButtonLink>
          </div>

          <div className="hero-rise hero-rise-4">
            <HeroShowcase />
          </div>
        </div>
      </div>
    </section>
  );
}
