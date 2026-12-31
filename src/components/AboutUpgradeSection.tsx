import { about, company, upgrade } from '../data/patternContent';
import { ButtonLink } from './ButtonLink';
import { NewsletterForm } from './NewsletterForm';
import { RailSection } from './RailSection';

const headingClasses =
  'font-display text-[clamp(1.75rem,1.35rem+1.2vw,2.25rem)] leading-[1.15] tracking-heading text-balance text-ink';

export function AboutUpgradeSection() {
  return (
    <RailSection id="contact" titleId="about-title" title={about.title} tone="bg">
      <div className="flex flex-col gap-12 lg:flex-row lg:gap-16">
        <div className="flex flex-col justify-between gap-7 lg:flex-1 lg:basis-0">
          <div className="flex flex-col gap-4">
            <h3 className={headingClasses}>{about.headline}</h3>
            <address className="text-sm leading-[1.6] text-ink-muted not-italic">
              {company.addressLine1}, {company.addressLine2}
              <br />
              <a
                href={company.emailHref}
                className="text-ink underline decoration-hairline decoration-1 underline-offset-4 transition-colors hover:decoration-primary"
              >
                {company.email}
              </a>
            </address>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {about.actions.map((action) => (
              <ButtonLink key={action.label} href={action.href} variant="secondary">
                {action.label}
              </ButtonLink>
            ))}
          </div>
        </div>

        <div
          id="upgrade"
          className="flex flex-col justify-between gap-7 border-t border-hairline pt-12 lg:flex-1 lg:basis-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-16"
        >
          <div className="flex flex-col gap-3">
            <h3 className={headingClasses}>{upgrade.title}</h3>
            <p className="text-sm leading-[1.6] text-pretty text-ink-muted">{upgrade.description}</p>
          </div>
          <NewsletterForm />
        </div>
      </div>
    </RailSection>
  );
}
