import type { MediaAsset, Product } from '../data/patternContent';
import { CapabilityRow } from './CapabilityRow';
import { RailSection } from './RailSection';

interface ProductSectionProps {
  product: Product;
  tone: 'bg' | 'surface';
  /** Alternate the split (Humble-style) by placing media on the left at wide sizes. */
  mediaFirst?: boolean;
}

function ProductMedia({ asset, frameTone }: { asset: MediaAsset; frameTone: string }) {
  if (asset.fit === 'cover') {
    return (
      <div className="h-[clamp(260px,42vw,440px)] overflow-hidden rounded-xs border border-hairline">
        <img
          src={asset.src}
          alt={asset.alt}
          width={asset.width}
          height={asset.height}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-center rounded-xs border border-hairline p-5 sm:p-7 ${frameTone}`}>
      <img
        src={asset.src}
        alt={asset.alt}
        width={asset.width}
        height={asset.height}
        loading="lazy"
        decoding="async"
        className="h-auto max-h-[424px] w-auto max-w-full"
      />
    </div>
  );
}

export function ProductSection({ product, tone, mediaFirst = false }: ProductSectionProps) {
  const titleId = `${product.id}-title`;
  // Product frames always sit one surface step away from their section ground.
  const frameTone = tone === 'bg' ? 'bg-surface' : 'bg-bg';

  return (
    <RailSection id={product.id} titleId={titleId} title={product.name} tone={tone}>
      <div className="flex flex-col gap-10 xl:flex-row xl:items-center xl:gap-14">
        <div className={`flex flex-col gap-6 xl:w-[440px] xl:shrink-0 ${mediaFirst ? 'xl:order-2' : ''}`}>
          <h3 className="max-w-[18ch] font-display text-[clamp(1.875rem,1.4rem+1.4vw,2.375rem)] leading-[1.12] tracking-heading text-balance text-ink xl:max-w-none">
            {product.headline}
          </h3>
          <p className="max-w-[60ch] text-sm leading-[1.6] text-pretty text-ink-muted">{product.description}</p>
          <ul className="border-b border-hairline">
            {product.capabilities.map((capability) => (
              <CapabilityRow key={capability}>{capability}</CapabilityRow>
            ))}
          </ul>
        </div>

        <div className={`min-w-0 flex-1 ${mediaFirst ? 'xl:order-1' : ''}`}>
          <ProductMedia asset={product.sectionMedia} frameTone={frameTone} />
        </div>
      </div>
    </RailSection>
  );
}
