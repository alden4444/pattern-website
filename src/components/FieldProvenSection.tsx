import { fieldProven } from '../data/patternContent';
import type { Metric } from '../data/patternContent';
import { LoopingVideo } from './LoopingVideo';
import { RailSection } from './RailSection';

function MetricReadout({ metric, divided }: { metric: Metric; divided: boolean }) {
  return (
    <div
      className={`flex flex-col justify-between gap-6 p-4 sm:gap-8 sm:p-7 ${divided ? 'border-l border-hairline' : ''}`}
    >
      {/* Label first for assistive tech; the figure leads visually. */}
      <dt className="order-2 text-xs leading-[1.35] font-medium text-ink-muted sm:text-sm">{metric.label}</dt>
      <dd className="order-1 font-display text-[clamp(2rem,0.9rem+4vw,4.5rem)] leading-none tracking-display text-ink tabular-nums lining-nums">
        {metric.value}
      </dd>
    </div>
  );
}

export function FieldProvenSection() {
  return (
    <RailSection
      id="field-proven"
      titleId="field-proven-title"
      title={
        <>
          <span className="lg:block">{fieldProven.titleLead}</span> {fieldProven.titleRest}
        </>
      }
      titleTone="quiet"
      tone="surface"
    >
      <div className="flex flex-col gap-10">
        <dl className="grid grid-cols-3 overflow-hidden rounded-xs border border-hairline bg-surface">
          {fieldProven.metrics.map((metric, index) => (
            <MetricReadout key={metric.label} metric={metric} divided={index > 0} />
          ))}
        </dl>

        <LoopingVideo
          video={fieldProven.video}
          className="h-[clamp(240px,32vw,380px)] rounded-xs border border-hairline"
        />
      </div>
    </RailSection>
  );
}
