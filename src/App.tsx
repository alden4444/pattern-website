import { products } from './data/patternContent';
import { AboutUpgradeSection } from './components/AboutUpgradeSection';
import { EcosystemSection } from './components/EcosystemSection';
import { FieldProvenSection } from './components/FieldProvenSection';
import { Hero } from './components/Hero';
import { ProductSection } from './components/ProductSection';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';

export default function App() {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[60] rounded-xs bg-ink px-4 py-2 text-sm font-medium text-ink-inverse focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <SiteHeader />

      <main id="main">
        <Hero />
        <EcosystemSection />
        {products.map((product, index) => (
          <ProductSection
            key={product.id}
            product={product}
            tone={index % 2 === 0 ? 'bg' : 'surface'}
            mediaFirst={index % 2 === 1}
          />
        ))}
        <FieldProvenSection />
        <AboutUpgradeSection />
      </main>

      <SiteFooter />
    </>
  );
}
