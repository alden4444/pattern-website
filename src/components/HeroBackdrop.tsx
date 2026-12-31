import { GrainGradient } from '@paper-design/shaders-react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

/**
 * A barely-there daylight haze behind the hero horizon, matching the Paper prototype's
 * GrainGradient settings. It drifts slowly by default and holds still for reduced motion.
 */
export function HeroBackdrop() {
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-bg">
      <GrainGradient
        className="absolute inset-0"
        style={{ backgroundColor: 'var(--color-bg)' }}
        colorBack="#F4F6F8"
        colors={['#F4F6F8', '#EAF1FB', '#DCEAFE']}
        shape="corners"
        softness={0.9}
        intensity={0.35}
        noise={0.06}
        scale={1.2}
        rotation={0}
        offsetX={0}
        offsetY={0}
        speed={prefersReducedMotion ? 0 : 0.18}
        frame={0}
        maxPixelCount={1920 * 1280}
      />
    </div>
  );
}
