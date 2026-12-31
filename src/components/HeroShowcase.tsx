import { useState } from 'react';
import { ArrowDown, Play } from 'lucide-react';
import { hero, products } from '../data/patternContent';
import type { MediaAsset, ProductId } from '../data/patternContent';
import { LoopingVideo, mediaControlClasses } from './LoopingVideo';

const layerBase =
  'absolute inset-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';

const layerState = (visible: boolean): string =>
  visible ? 'opacity-100 scale-100' : 'pointer-events-none opacity-0 scale-[1.015]';

function StageMedia({ asset }: { asset: MediaAsset }) {
  if (asset.fit === 'cover') {
    return (
      <img
        src={asset.src}
        alt={asset.alt}
        width={asset.width}
        height={asset.height}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-surface-subtle p-5 sm:p-10 lg:p-12">
      <img
        src={asset.src}
        alt={asset.alt}
        width={asset.width}
        height={asset.height}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-contain"
      />
    </div>
  );
}

/**
 * Hero centrepiece: Pattern's real looping ramp footage with a Seasats-style 3-product dock.
 * Pressing a product crossfades its media into the stage; pressing it again (or the play
 * control) returns to the footage. The arrow beside each product jumps to its section.
 */
export function HeroShowcase() {
  const [activeId, setActiveId] = useState<ProductId | null>(null);
  // The underline keeps its last position while hidden so it slides, never jumps, back in.
  const [indicatorIndex, setIndicatorIndex] = useState(0);

  const selectProduct = (id: ProductId, index: number) => {
    setIndicatorIndex(index);
    setActiveId((current) => (current === id ? null : id));
  };

  const showingVideo = activeId === null;

  return (
    <div className="overflow-hidden rounded-xs border border-hairline bg-surface">
      <div id="hero-stage" className="relative aspect-[4/3] sm:aspect-video lg:aspect-auto lg:h-[500px]">
        <div className={`${layerBase} ${layerState(showingVideo)}`} inert={!showingVideo}>
          <LoopingVideo video={hero.video} suspended={!showingVideo} className="h-full w-full" />
        </div>

        {products.map((product) => {
          const visible = activeId === product.id;
          return (
            <div key={product.id} className={`${layerBase} ${layerState(visible)}`} inert={!visible}>
              <StageMedia asset={product.dockMedia} />
            </div>
          );
        })}

        {!showingVideo && (
          <button
            type="button"
            className={mediaControlClasses}
            onClick={() => setActiveId(null)}
            aria-label={`Show the ${hero.video.controlNoun}`}
          >
            <Play aria-hidden="true" size={14} strokeWidth={1.75} className="translate-x-px" />
          </button>
        )}
      </div>

      <div className="relative grid grid-cols-3 border-t border-hairline" role="group" aria-label="Pattern products">
        {products.map((product, index) => {
          const pressed = activeId === product.id;
          return (
            <div
              key={product.id}
              className={`flex min-w-0 items-start ${index > 0 ? 'border-l border-hairline' : ''}`}
            >
              <button
                type="button"
                aria-pressed={pressed}
                aria-controls="hero-stage"
                onClick={() => selectProduct(product.id, index)}
                className="flex min-w-0 flex-1 flex-col gap-1 self-stretch py-3.5 pr-1 pl-3 text-left transition-colors duration-150 hover:bg-bg/70 focus-visible:-outline-offset-2 sm:py-[18px] sm:pl-6 motion-reduce:transition-none"
              >
                <span className="text-sm font-semibold text-ink">{product.name}</span>
                <span className="hidden text-xs leading-[1.4] text-ink-muted sm:block">{product.headline}</span>
              </button>
              <a
                href={`#${product.id}`}
                aria-label={`Go to the ${product.name} section`}
                className="mt-2.5 mr-1.5 inline-flex size-8 shrink-0 items-center justify-center rounded-xs text-ink-muted transition-colors duration-150 hover:bg-bg hover:text-primary focus-visible:-outline-offset-2 sm:mt-3 sm:mr-3 motion-reduce:transition-none"
              >
                <ArrowDown aria-hidden="true" size={15} strokeWidth={1.75} />
              </a>
            </div>
          );
        })}

        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 left-0 h-0.5 w-1/3 bg-primary transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${showingVideo ? 'opacity-0' : 'opacity-100'}`}
          style={{ transform: `translateX(${indicatorIndex * 100}%)` }}
        />
      </div>
    </div>
  );
}
