import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard.tsx';
import { QuickViewModal } from '../components/QuickViewModal.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useStorefront } from '../context/StorefrontContext.tsx';
import type { Product } from '../types/ecommerce.ts';

export function HomePage() {
  const { pick, t, isRtl } = useLanguage();
  const { products, collections, categories, websiteContent, loading } = useStorefront();
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterDone, setNewsletterDone] = useState(false);

  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const featuredProducts = products
    .filter((p) => p.featured || p.newArrival)
    .slice(0, 6);
  const homeCollections = collections.filter((c) => c.showOnHome).slice(0, 3);

  const handleNewsletter = async (e: FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    const res = await fetch('/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: newsletterEmail.trim() }),
    });
    if (res.ok) {
      setNewsletterDone(true);
      setNewsletterEmail('');
    }
  };

  return (
    <div>
      {/* 1. Editorial Hero Banner */}
      <section className="relative h-[78vh] min-h-[520px] max-h-[820px] w-full overflow-hidden bg-[#171717]">
        <SafeImage
          src={websiteContent?.heroImage}
          alt={websiteContent ? pick(websiteContent.heroTitleEn, websiteContent.heroTitleAr) : 'Maison Qamar'}
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/15" />

        <div className="absolute inset-0 mx-auto flex max-w-[1440px] flex-col justify-end px-4 pb-14 sm:px-8 sm:pb-20">
          <div className="max-w-2xl text-white">
            <h1 className="font-editorial text-4xl font-medium leading-[1.08] tracking-tight text-balance sm:text-5xl lg:text-6xl">
              {websiteContent
                ? pick(websiteContent.heroTitleEn, websiteContent.heroTitleAr)
                : 'Quiet Luxury, Tailored Across Continents'}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
              {websiteContent
                ? pick(websiteContent.heroSubtitleEn, websiteContent.heroSubtitleAr)
                : ''}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 bg-white px-6 py-3 text-xs font-semibold tracking-wide text-[#171717] transition-colors hover:bg-[#FAF9F6] whitespace-nowrap"
              >
                <span>
                  {websiteContent
                    ? pick(websiteContent.heroPrimaryCtaEn, websiteContent.heroPrimaryCtaAr)
                    : t.nav.shop}
                </span>
                <ArrowIcon className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/new-arrivals"
                className="inline-flex items-center gap-2 border border-white/60 bg-black/25 px-6 py-3 text-xs font-medium tracking-wide text-white backdrop-blur-xs transition-colors hover:bg-white hover:text-[#171717] whitespace-nowrap"
              >
                <span>
                  {websiteContent
                    ? pick(websiteContent.heroSecondaryCtaEn, websiteContent.heroSecondaryCtaAr)
                    : t.nav.newArrivals}
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Atelier Pieces Grid */}
      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E8E5E0] pb-6 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-editorial text-3xl font-medium text-[#171717] sm:text-4xl">
              {t.home.featuredTitle}
            </h2>
            <p className="mt-1.5 text-sm text-[#777777]">
              {t.home.featuredSubtitle}
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717] hover:text-[#B69A75] whitespace-nowrap"
          >
            <span>{t.home.viewAll}</span>
            <ArrowIcon className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="aspect-[3/4] animate-pulse bg-[#EAE6DE]" />
            ))}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        )}
      </section>

      {/* 3. Featured Collections & Categories */}
      <section className="border-y border-[#E8E5E0] bg-white">
        <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 sm:py-20">
          <div className="flex items-end justify-between border-b border-[#E8E5E0] pb-5">
            <h2 className="font-editorial text-3xl font-medium text-[#171717]">
              {t.home.collectionsTitle}
            </h2>
            <Link
              to="/collections"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717] hover:text-[#B69A75]"
            >
              <span>{t.home.viewAll}</span>
              <ArrowIcon className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            {homeCollections.map((col) => (
              <Link
                key={col.id}
                to={`/shop?collection=${col.slug}`}
                className="group block"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F2EFE9]">
                  <SafeImage
                    src={col.bannerImage}
                    alt={pick(col.nameEn, col.nameAr)}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <h3 className="mt-4 font-editorial text-2xl font-medium text-[#171717] group-hover:text-[#B69A75]">
                  {pick(col.nameEn, col.nameAr)}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-sm text-[#777777]">
                  {pick(col.descriptionEn, col.descriptionAr)}
                </p>
              </Link>
            ))}
          </div>

          {/* Clean text category strip */}
          <div className="mt-14 pt-8 border-t border-[#E8E5E0] flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs font-semibold tracking-wider text-[#777777]">
              {t.home.categoriesTitle}
            </span>
            <div className="flex flex-wrap items-center gap-6">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/shop?category=${cat.slug}`}
                  className="text-sm text-[#171717] hover:text-[#B69A75] transition-colors"
                >
                  {pick(cat.nameEn, cat.nameAr)}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Brand Story & Private Salon Newsletter */}
      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 sm:py-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div>
            <h2 className="font-editorial text-3xl font-medium text-[#171717] text-balance sm:text-4xl">
              {websiteContent
                ? pick(websiteContent.brandStoryTitleEn, websiteContent.brandStoryTitleAr)
                : ''}
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#555555] sm:text-base">
              {websiteContent
                ? pick(websiteContent.brandStoryBodyEn, websiteContent.brandStoryBodyAr)
                : ''}
            </p>
            <div className="mt-6 flex flex-wrap gap-6 text-xs text-[#777777]">
              <span>USD ($) Global Pricing</span>
              <span aria-hidden="true">·</span>
              <span>Pakistan &amp; UAE COD</span>
              <span aria-hidden="true">·</span>
              <span>Apple Pay &amp; Google Pay</span>
            </div>
          </div>

          <div className="border border-[#E8E5E0] bg-white p-8 sm:p-10">
            <h3 className="font-editorial text-2xl font-medium text-[#171717]">
              {t.home.newsletterTitle}
            </h3>
            <p className="mt-2 text-sm text-[#777777]">
              {t.home.newsletterDesc}
            </p>
            {newsletterDone ? (
              <p className="mt-5 text-sm font-medium text-[#16A34A]">
                {t.home.newsletterSuccess}
              </p>
            ) : (
              <form onSubmit={handleNewsletter} className="mt-6 flex flex-col gap-3 sm:flex-row">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder={t.home.newsletterPlaceholder}
                  className="flex-1 border border-[#E8E5E0] bg-[#FAF9F6] px-4 py-3 text-sm text-[#171717] focus:border-[#171717] focus:outline-none"
                />
                <button
                  type="submit"
                  className="bg-[#171717] px-6 py-3 text-xs font-semibold tracking-wide text-white hover:bg-[#2a2a2a] whitespace-nowrap"
                >
                  {t.home.newsletterButton}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
