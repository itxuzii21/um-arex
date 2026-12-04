'use client';

import Link from 'next/link';
import StoreHeader from '../components/StoreHeader';
import StoreFooter from '../components/StoreFooter';
import ProductGrid from '../components/ProductGrid';
import OfferBanner from '../components/OfferBanner';
import { useStore } from '@/lib/StoreProvider';

export default function Home() {
  const { products, content, status } = useStore();
  const home = content.home;
  const featuredOrder = new Map(
    (content.showcase.featuredProductIds || []).map((id, index) => [String(id), index])
  );
  const sortedProducts = [...products].sort((a, b) => {
    const featuredDifference = Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
    if (featuredDifference) return featuredDifference;
    return (featuredOrder.get(String(a.id)) ?? Infinity) - (featuredOrder.get(String(b.id)) ?? Infinity);
  });
  const featuredProducts = sortedProducts.filter((product) => product.isFeatured);
  const homeProducts = (featuredProducts.length ? featuredProducts : sortedProducts).slice(0, 8);
  const loading = status === 'loading' && products.length === 0;

  return (
    <main className="min-h-screen bg-[#1c110b] text-[#f5f0eb]" suppressHydrationWarning>
      <StoreHeader activePage="home" />

      <OfferBanner />

      <section
        className="hero"
        style={{
          backgroundImage: `linear-gradient(rgba(28, 17, 11, 0.6), rgba(28, 17, 11, 0.9)), url(${JSON.stringify(home.heroImage)})`,
        }}
      >
        <div className="hero-content">
          <span className="sub-title">{home.heroSubtitle}</span>
          <h1>{home.heroTitle}</h1>
          <p>{home.heroDescription}</p>
          <a href="#collection" className="btn-primary">{home.heroButtonText}</a>
        </div>
      </section>

      <section id="collection" className="products-section">
        <div className="section-header">
          <h2>{home.sectionTitle}</h2>
          <p style={{ maxWidth: '650px', margin: '15px auto 0', color: '#bdb3ac', fontFamily: 'Montserrat, sans-serif', lineHeight: 1.7 }}>
            {home.sectionSubtitle}
          </p>
          <div className="divider"></div>
        </div>

        <div id="live-products-grid">
          <ProductGrid
            products={homeProducts}
            loading={loading}
            emptyMessage="Our premium leather collection is being prepared."
          />
        </div>

        {!loading && products.length > 0 && (
          <div style={{ textAlign: 'center', marginTop: '50px' }}>
            <Link href="/collections" className="btn-primary">VIEW ALL COLLECTIONS</Link>
          </div>
        )}
      </section>

      <section className="features">
        {[1, 2, 3].map((number) => (
          <div className="feature-item" key={number}>
            <i className={home[`feature${number}Icon`]}></i>
            <h3>{home[`feature${number}Title`]}</h3>
            <p>{home[`feature${number}Desc`]}</p>
          </div>
        ))}
      </section>

      <section
        style={{
          padding: '90px 20px',
          textAlign: 'center',
          background: 'linear-gradient(rgba(28,17,11,.94),rgba(28,17,11,.98))',
          borderTop: '1px solid rgba(212,175,55,.15)',
          borderBottom: '1px solid rgba(212,175,55,.15)',
        }}
      >
        <span style={{ color: '#d4af37', fontFamily: 'Montserrat, sans-serif', fontSize: '12px', letterSpacing: '4px' }}>
          {home.storyTag}
        </span>
        <h2 style={{ marginTop: '15px', fontFamily: 'Playfair Display, serif', fontSize: 'clamp(32px, 5vw, 55px)', fontWeight: 500 }}>
          {home.storyTitle}
        </h2>
        <p style={{ maxWidth: '650px', margin: '20px auto 30px', color: '#bdb3ac', fontFamily: 'Montserrat, sans-serif', lineHeight: 1.8 }}>
          {home.storyDescription}
        </p>
        <Link href="/about" className="btn-secondary">{home.storyCtaText}</Link>
      </section>

      <StoreFooter />

      <Link
        href="/admin"
        className="admin-trigger"
        aria-label="Admin portal"
        title="Admin portal"
        style={{ position: 'fixed', bottom: 0, right: 0, width: '30px', height: '30px', background: 'transparent', cursor: 'pointer', zIndex: 9999 }}
      />
    </main>
  );
}
