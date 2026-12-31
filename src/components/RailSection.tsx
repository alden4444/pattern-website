import type { ReactNode } from 'react';

interface RailSectionProps {
  id: string;
  titleId: string;
  /** The section name that lives in the persistent 288px left rail. */
  title: ReactNode;
  /** `quiet` for statement-style rail titles, `strong` for product names. */
  titleTone?: 'quiet' | 'strong';
  tone?: 'bg' | 'surface';
  children: ReactNode;
}

const titleTones = {
  quiet: 'text-sm font-medium leading-[1.4]',
  strong: 'text-base font-semibold leading-[1.3]',
} as const;

/**
 * runner.now-style geometry: a fixed 288px rail, a 1px vertical hairline, and an open stage.
 * Below `lg` the rail collapses into a full-width band separated by a horizontal hairline.
 */
export function RailSection({
  id,
  titleId,
  title,
  titleTone = 'strong',
  tone = 'bg',
  children,
}: RailSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className={`border-t border-hairline ${tone === 'surface' ? 'bg-surface' : 'bg-bg'}`}
    >
      <div className="lg:flex">
        <div className="border-b border-hairline px-5 py-4 sm:px-10 lg:w-[289px] lg:shrink-0 lg:border-r lg:border-b-0 lg:py-16 lg:pr-8 lg:pl-12">
          <h2 id={titleId} className={`text-ink lg:max-w-[208px] ${titleTones[titleTone]}`}>
            {title}
          </h2>
        </div>
        <div className="min-w-0 flex-1 px-5 py-12 sm:px-10 sm:py-14 lg:p-16">{children}</div>
      </div>
    </section>
  );
}
