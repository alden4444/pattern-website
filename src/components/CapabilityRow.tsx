import type { ReactNode } from 'react';

/** 10px geometric reticle: a machined square frame around a solid signal-blue core. */
export function Reticle() {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      aria-hidden="true"
      focusable="false"
      className="block shrink-0"
      shapeRendering="crispEdges"
    >
      <rect x="1" y="1" width="8" height="8" fill="none" stroke="var(--color-primary)" strokeWidth="1.25" />
      <rect x="3.5" y="3.5" width="3" height="3" fill="var(--color-primary)" />
    </svg>
  );
}

/** One hairline-ruled capability. Use inside a `<ul>` that carries the closing bottom rule. */
export function CapabilityRow({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-3.5 border-t border-hairline py-3.5 text-sm leading-[1.45] text-ink">
      <span className="flex h-[1.45em] w-[18px] shrink-0 items-center">
        <Reticle />
      </span>
      <span className="min-w-0 text-pretty">{children}</span>
    </li>
  );
}
