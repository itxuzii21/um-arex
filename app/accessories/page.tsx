"use client";

import Link from "next/link";
import ProductCard from "../components/ProductCard";
import { useStore } from "../data/StoreProvider";
import { ACCESSORIES_CATEGORY_NAME } from "../data/catalog";
import {
  HOME_PRODUCT_GRID_SIZE_CLASSES,
  normalizePageLayout,
} from "../data/pageLayout";

export default function AccessoriesPage() {
  const { products, settings } = useStore();
  const content = settings.pages.accessories;
  const accessories = products.filter(
    (product) => product.category.trim().toLowerCase() === ACCESSORIES_CATEGORY_NAME.toLowerCase()
  );
  const layout = normalizePageLayout("accessories", settings.pageLayouts.accessories);
  const sectionStyle = (id: string) => ({ order: layout.sectionOrder.indexOf(id) });

  return (
    <div className="relative min-h-screen overflow-hidden bg-brand-green-dark text-brand-cream">
      <div className="pointer-events-none absolute left-1/4 top-[18%] z-0 h-[420px] w-[420px] rounded-full bg-brand-gold/5 blur-[130px]" />
      <div className="relative z-10 mx-auto flex max-w-7xl flex-col px-5 py-16 sm:px-8 md:py-24">
        <section id="accessories-intro" style={sectionStyle("accessories-intro")} className="mb-16 text-center md:mb-20">
          <span className="mb-3 block text-[10px] font-bold uppercase tracking-[0.4em] text-brand-gold">{content.eyebrow}</span>
          <h1 className="mb-5 font-serif text-4xl text-brand-cream md:text-5xl">{content.title}</h1>
          <p className="mx-auto max-w-2xl text-sm font-light leading-relaxed text-brand-cream-muted md:text-base">
            {content.description}
          </p>
        </section>

        <section id="accessories-products" style={sectionStyle("accessories-products")}>
          {accessories.length ? (
            <div className={`grid ${HOME_PRODUCT_GRID_SIZE_CLASSES[layout.cardSizes.accessoriesProducts]} gap-5 md:gap-6`}>
              {accessories.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          ) : (
            <div className="rounded-3xl border border-brand-gold/15 bg-brand-green-mid/30 px-6 py-14 text-center md:py-20">
              <h2 className="font-serif text-2xl text-brand-cream md:text-3xl">{content.emptyTitle}</h2>
              <p className="mx-auto mt-3 max-w-lg text-sm font-light leading-relaxed text-brand-cream-muted">
                {content.emptyDescription}
              </p>
              <Link href="/" className="mt-7 inline-flex rounded-full border border-brand-gold/40 px-6 py-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-gold transition-colors hover:bg-brand-gold hover:text-brand-green-dark">
                {content.exploreCollectionLabel}
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
