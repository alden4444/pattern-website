import { ecosystem } from '../data/patternContent';
import { RailSection } from './RailSection';

export function EcosystemSection() {
  return (
    <RailSection id="ecosystem" titleId="ecosystem-title" title={ecosystem.title} titleTone="quiet" tone="surface">
      <div className="flex flex-col gap-10 sm:gap-12">
        <p className="max-w-[780px] font-display text-[clamp(1.875rem,1.25rem+1.9vw,2.625rem)] leading-[1.15] tracking-heading text-balance text-ink">
          {ecosystem.statement}
        </p>

        <ul className="grid border-y border-hairline sm:grid-cols-3">
          {ecosystem.pillars.map((pillar, index) => (
            <li
              key={pillar}
              className={`flex items-center gap-3 py-5 sm:pr-6 ${
                index > 0 ? 'border-t border-hairline sm:border-t-0 sm:border-l sm:pl-6' : ''
              }`}
            >
              <span aria-hidden="true" className="size-1.5 shrink-0 bg-primary" />
              <span className="text-base font-medium text-ink">{pillar}</span>
            </li>
          ))}
        </ul>
      </div>
    </RailSection>
  );
}
