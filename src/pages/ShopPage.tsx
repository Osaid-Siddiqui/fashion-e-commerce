import { SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard.tsx';
import { QuickViewModal } from '../components/QuickViewModal.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useStorefront } from '../context/StorefrontContext.tsx';
import type { Product } from '../types/ecommerce.ts';

interface ShopPageProps {
  mode?: 'all' | 'new-arrivals' | 'search';
}

export function ShopPage({ mode = 'all' }: ShopPageProps) {
  const { pick, t } = useLanguage();
  const { products, categories, collections, loading } = useStorefront();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || 'all',
  );
  const [selectedCollection, setSelectedCollection] = useState(
    searchParams.get('collection') || 'all',
  );
  const [selectedSize, setSelectedSize] = useState('all');
  const [selectedColor, setSelectedColor] = useState('all');
  const [maxPrice, setMaxPrice] = useState<number>(1200);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [newOnly, setNewOnly] = useState(mode === 'new-arrivals');
  const [sortBy, setSortBy] = useState<
    'featured' | 'newest' | 'price-asc' | 'price-desc' | 'best-selling'
  >('featured');
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSelectedCollection(searchParams.get('collection') || 'all');
    setSearchQuery(searchParams.get('q') || '');
  }, [searchParams]);

  useEffect(() => {
    setNewOnly(mode === 'new-arrivals');
  }, [mode]);

  const allSizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.variants.forEach((v) => set.add(v.size)));
    return Array.from(set);
  }, [products]);

  const allColors = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.variants.forEach((v) => set.add(v.color)));
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all') {
        const cat = categories.find((c) => c.slug === selectedCategory || c.id === selectedCategory);
        if (!cat || p.categoryId !== cat.id) return false;
      }
      if (selectedCollection !== 'all') {
        const col = collections.find((c) => c.slug === selectedCollection || c.id === selectedCollection);
        if (!col || !p.collectionIds.includes(col.id)) return false;
      }
      if (selectedSize !== 'all' && !p.variants.some((v) => v.size === selectedSize)) {
        return false;
      }
      if (selectedColor !== 'all' && !p.variants.some((v) => v.color === selectedColor)) {
        return false;
      }
      const price = p.salePriceUsd ?? p.priceUsd;
      if (price > maxPrice) return false;
      if (inStockOnly && !p.variants.some((v) => v.stock > 0)) return false;
      if (onSaleOnly && !(p.salePriceUsd && p.salePriceUsd < p.priceUsd)) return false;
      if (newOnly && !p.newArrival) return false;
      if (q) {
        const hay = `${p.nameEn} ${p.nameAr} ${p.descriptionEn} ${p.descriptionAr} ${p.tags.join(' ')} ${p.variants.map((v) => v.sku).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const pa = a.salePriceUsd ?? a.priceUsd;
      const pb = b.salePriceUsd ?? b.priceUsd;
      if (sortBy === 'price-asc') return pa - pb;
      if (sortBy === 'price-desc') return pb - pa;
      if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt);
      if (sortBy === 'best-selling') return b.soldCount - a.soldCount;
      return Number(b.featured) - Number(a.featured);
    });
  }, [
    products,
    categories,
    collections,
    selectedCategory,
    selectedCollection,
    selectedSize,
    selectedColor,
    maxPrice,
    inStockOnly,
    onSaleOnly,
    newOnly,
    sortBy,
    searchQuery,
  ]);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedCollection('all');
    setSelectedSize('all');
    setSelectedColor('all');
    setMaxPrice(1200);
    setInStockOnly(false);
    setOnSaleOnly(false);
    setNewOnly(mode === 'new-arrivals');
    setSearchQuery('');
    setSearchParams({});
  };

  const pageHeading =
    mode === 'new-arrivals'
      ? t.nav.newArrivals
      : mode === 'search' && searchQuery
        ? `${t.nav.search}: "${searchQuery}"`
        : t.shop.title;

  const filterPanel = (
    <div className="space-y-7">
      {/* Search inside filters */}
      <div>
        <label className="block text-xs font-semibold text-[#171717] mb-2">
          {t.nav.search}
        </label>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.common.searchPlaceholder}
          className="w-full border border-[#E8E5E0] bg-white px-3 py-2 text-sm focus:border-[#171717] focus:outline-none"
        />
      </div>

      {/* Category */}
      <div>
        <h3 className="text-xs font-semibold text-[#171717] mb-2.5">
          {t.nav.categories}
        </h3>
        <div className="space-y-1.5 text-sm">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`block w-full text-start py-1 ${
              selectedCategory === 'all' ? 'font-semibold text-[#171717]' : 'text-[#666666] hover:text-[#171717]'
            }`}
          >
            {t.shop.allCategories}
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCategory(c.slug)}
              className={`block w-full text-start py-1 ${
                selectedCategory === c.slug || selectedCategory === c.id
                  ? 'font-semibold text-[#171717]'
                  : 'text-[#666666] hover:text-[#171717]'
              }`}
            >
              {pick(c.nameEn, c.nameAr)}
            </button>
          ))}
        </div>
      </div>

      {/* Collection */}
      <div>
        <h3 className="text-xs font-semibold text-[#171717] mb-2.5">
          {t.nav.collections}
        </h3>
        <select
          value={selectedCollection}
          onChange={(e) => setSelectedCollection(e.target.value)}
          className="w-full border border-[#E8E5E0] bg-white px-3 py-2 text-sm text-[#171717] focus:border-[#171717] focus:outline-none"
        >
          <option value="all">{t.shop.allCollections}</option>
          {collections.map((c) => (
            <option key={c.id} value={c.slug}>
              {pick(c.nameEn, c.nameAr)}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <div className="flex items-center justify-between text-xs font-semibold text-[#171717] mb-2">
          <span>{t.shop.priceRange}</span>
          <span className="tabular-nums">${maxPrice}</span>
        </div>
        <input
          type="range"
          min={100}
          max={1200}
          step={25}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#171717]"
        />
      </div>

      {/* Size & Color */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#171717] mb-1.5">
            {t.common.size}
          </label>
          <select
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            className="w-full border border-[#E8E5E0] bg-white px-2.5 py-2 text-xs text-[#171717]"
          >
            <option value="all">{t.shop.allSizes}</option>
            {allSizes.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#171717] mb-1.5">
            {t.common.color}
          </label>
          <select
            value={selectedColor}
            onChange={(e) => setSelectedColor(e.target.value)}
            className="w-full border border-[#E8E5E0] bg-white px-2.5 py-2 text-xs text-[#171717]"
          >
            <option value="all">{t.shop.allColors}</option>
            {allColors.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Checkboxes */}
      <div className="space-y-2.5 text-sm text-[#333333]">
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="accent-[#171717]"
          />
          <span>{t.shop.inStockOnly}</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={onSaleOnly}
            onChange={(e) => setOnSaleOnly(e.target.checked)}
            className="accent-[#171717]"
          />
          <span>{t.shop.onSaleOnly}</span>
        </label>
        <label className="flex items-center gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={newOnly}
            onChange={(e) => setNewOnly(e.target.checked)}
            className="accent-[#171717]"
          />
          <span>{t.shop.newArrivalsOnly}</span>
        </label>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full border border-[#E8E5E0] bg-white py-2 text-xs font-medium text-[#171717] hover:border-[#171717]"
      >
        {t.common.resetFilters}
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E8E5E0] pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-4xl font-medium text-[#171717]">
            {pageHeading}
          </h1>
          <p className="mt-1.5 text-xs text-[#777777] tabular-nums">
            {t.shop.showingCount} {filteredProducts.length} {t.shop.pieces}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="flex items-center gap-2 border border-[#E8E5E0] bg-white px-4 py-2 text-xs font-medium text-[#171717] lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{t.shop.filters}</span>
          </button>

          <div className="flex items-center gap-2">
            <label className="text-xs text-[#777777] whitespace-nowrap">
              {t.shop.sortBy}
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="border border-[#E8E5E0] bg-white px-3 py-2 text-xs font-medium text-[#171717] focus:border-[#171717] focus:outline-none"
            >
              <option value="featured">{t.shop.sortFeatured}</option>
              <option value="newest">{t.shop.sortNewest}</option>
              <option value="price-asc">{t.shop.sortPriceLow}</option>
              <option value="price-desc">{t.shop.sortPriceHigh}</option>
              <option value="best-selling">{t.shop.sortBestSelling}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Desktop Filters */}
        <aside className="hidden lg:col-span-3 lg:block">{filterPanel}</aside>

        {/* Mobile Filters */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 bg-black/45 lg:hidden">
            <div className="h-full w-80 max-w-full overflow-y-auto bg-[#FAF9F6] p-6">
              <div className="mb-6 flex items-center justify-between border-b border-[#E8E5E0] pb-3">
                <span className="font-editorial text-xl font-medium">
                  {t.shop.filters}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {filterPanel}
            </div>
          </div>
        )}

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="aspect-[3/4] animate-pulse bg-[#EAE6DE]" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="border border-[#E8E5E0] bg-white py-16 text-center">
              <p className="text-sm text-[#777777]">{t.common.noResults}</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 bg-[#171717] px-5 py-2.5 text-xs font-medium text-white"
              >
                {t.common.resetFilters}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-7 gap-y-11 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
