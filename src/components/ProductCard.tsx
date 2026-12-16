import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useStorefront } from '../context/StorefrontContext.tsx';
import type { Product } from '../types/ecommerce.ts';
import { SafeImage } from './SafeImage.tsx';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { pick, t } = useLanguage();
  const { categories } = useStorefront();
  const { addToCart, toggleWishlist, wishlistIds } = useCart();

  const category = categories.find((c) => c.id === product.categoryId);
  const primaryImage =
    product.images.find((i) => i.isPrimary) || product.images[0];
  const inStockVariants = product.variants.filter((v) => v.stock > 0);
  const defaultVariant = inStockVariants[0] || product.variants[0];
  const isSoldOut = inStockVariants.length === 0;
  const isWishlisted = wishlistIds.includes(product.id);
  const activePrice = product.salePriceUsd ?? product.priceUsd;
  const hasSale =
    typeof product.salePriceUsd === 'number' &&
    product.salePriceUsd < product.priceUsd;

  const uniqueColors = Array.from(
    new Map(product.variants.map((v) => [v.color, v.colorHex])).entries(),
  );
  const uniqueSizes = Array.from(new Set(product.variants.map((v) => v.size)));

  const statusLabel = isSoldOut
    ? t.common.outOfStock
    : hasSale
      ? `${t.common.sale} · -${Math.round(((product.priceUsd - activePrice) / product.priceUsd) * 100)}%`
      : product.newArrival
        ? t.common.newArrival
        : null;

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F2EFE9]">
        <Link
          to={`/product/${product.slug}`}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]"
        >
          <SafeImage
            src={primaryImage?.url}
            alt={pick(primaryImage?.altEn || product.nameEn, primaryImage?.altAr || product.nameAr)}
            fallbackLabel={pick(product.nameEn, product.nameAr)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </Link>

        {/* Wishlist & Quick Actions */}
        <div className="absolute top-3 end-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={isWishlisted ? t.product.wishlistSaved : t.product.wishlistAdd}
            className="flex h-9 w-9 items-center justify-center bg-white/90 text-[#171717] backdrop-blur-sm transition-colors hover:bg-[#171717] hover:text-white"
          >
            <Heart
              className={`h-4 w-4 ${isWishlisted ? 'fill-[#B69A75] text-[#B69A75]' : ''}`}
            />
          </button>
          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              aria-label={t.common.quickView}
              className="flex h-9 w-9 items-center justify-center bg-white/90 text-[#171717] backdrop-blur-sm transition-colors hover:bg-[#171717] hover:text-white"
            >
              <Eye className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Bottom quick add bar on hover */}
        {!isSoldOut && defaultVariant && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition-all duration-200 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
            <button
              type="button"
              onClick={() => addToCart(product, defaultVariant, 1)}
              className="flex w-full items-center justify-center gap-2 bg-[#171717]/95 px-4 py-2.5 text-xs font-medium tracking-wide text-white transition-colors hover:bg-[#171717] whitespace-nowrap"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>{t.common.addToCart}</span>
            </button>
          </div>
        )}
      </div>

      {/* Metadata & Typography — Zero-Pill Discipline */}
      <div className="mt-3.5 flex flex-1 flex-col justify-between gap-1.5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#777777]">
            <span className="truncate">
              {category ? pick(category.nameEn, category.nameAr) : ''}
              {statusLabel ? ` · ${statusLabel}` : ''}
            </span>
          </div>
          <Link
            to={`/product/${product.slug}`}
            className="mt-1 block text-[15px] font-medium leading-snug text-[#171717] transition-colors hover:text-[#B69A75]"
          >
            {pick(product.nameEn, product.nameAr)}
          </Link>
        </div>

        <div className="mt-1 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-[#171717]">
              ${activePrice.toFixed(2)}
            </span>
            {hasSale && (
              <span className="text-xs text-[#777777] line-through">
                ${product.priceUsd.toFixed(2)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1" aria-label={t.common.color}>
              {uniqueColors.slice(0, 3).map(([colorName, hex]) => (
                <span
                  key={colorName}
                  title={colorName}
                  className="h-2.5 w-2.5 rounded-full border border-[#E8E5E0]"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <span className="text-[11px] text-[#777777] tabular-nums">
              {uniqueSizes.slice(0, 4).join(' / ')}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
