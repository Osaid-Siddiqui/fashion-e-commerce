import { Check, Heart, Minus, Plus, Ruler, Star, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useStorefront } from '../context/StorefrontContext.tsx';
import type { Product, Review } from '../types/ecommerce.ts';

export function ProductDetailPage() {
  const { slug } = useParams();
  const { pick, t } = useLanguage();
  const { categories } = useStorefront();
  const { addToCart, toggleWishlist, wishlistIds } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Review form state
  const [revName, setRevName] = useState('');
  const [revEmail, setRevEmail] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revSubmitted, setRevSubmitted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/products/${slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled) return;
        if (json?.product) {
          const p = json.product as Product;
          setProduct(p);
          setReviews(json.reviews || []);
          setRelated(json.related || []);
          const firstAvail = p.variants.find((v) => v.stock > 0) || p.variants[0];
          setSelectedColor(firstAvail?.color || '');
          setSelectedSize(firstAvail?.size || '');
          setActiveImgIdx(0);
          setQuantity(1);
        } else {
          setProduct(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div className="aspect-[3/4] animate-pulse bg-[#EAE6DE]" />
          <div className="h-96 animate-pulse bg-[#EAE6DE]" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-editorial text-3xl text-[#171717]">Piece Not Found</h1>
        <Link
          to="/shop"
          className="mt-6 inline-block bg-[#171717] px-6 py-3 text-xs font-medium text-white"
        >
          {t.common.continueShopping}
        </Link>
      </div>
    );
  }

  const category = categories.find((c) => c.id === product.categoryId);
  const uniqueColors = Array.from(
    new Map(product.variants.map((v) => [v.color, v.colorHex])).entries(),
  );
  const sizesForColor = product.variants.filter(
    (v) => v.color === selectedColor,
  );
  const selectedVariant =
    product.variants.find(
      (v) => v.color === selectedColor && v.size === selectedSize,
    ) ||
    sizesForColor[0] ||
    product.variants[0];

  const activePrice = product.salePriceUsd ?? product.priceUsd;
  const isWishlisted = wishlistIds.includes(product.id);
  const primaryImages = product.images.length > 0 ? product.images : [];

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: product.id,
        customerName: revName,
        customerEmail: revEmail,
        rating: revRating,
        title: revTitle,
        comment: revComment,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      setReviews((prev) => [json.review, ...prev]);
      setRevSubmitted(true);
      setRevName('');
      setRevEmail('');
      setRevTitle('');
      setRevComment('');
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8">
      {/* Main 2-column Contiguous Purchase Module */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Sticky Gallery */}
        <div className="lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            {primaryImages.length > 1 && (
              <div className="order-2 flex gap-3 sm:order-1 sm:col-span-2 sm:flex-col">
                {primaryImages.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImgIdx(idx)}
                    className={`aspect-[3/4] w-20 sm:w-full overflow-hidden border ${
                      activeImgIdx === idx ? 'border-[#171717]' : 'border-[#E8E5E0] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={img.url}
                      alt={pick(img.altEn, img.altAr)}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
            <div
              className={`order-1 aspect-[3/4] overflow-hidden bg-[#F2EFE9] sm:order-2 ${
                primaryImages.length > 1 ? 'sm:col-span-10' : 'sm:col-span-12'
              }`}
            >
              <SafeImage
                src={primaryImages[activeImgIdx]?.url}
                alt={pick(product.nameEn, product.nameAr)}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Right: Purchase Module */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 space-y-6">
            <div>
              {category && (
                <Link
                  to={`/shop?category=${category.slug}`}
                  className="text-xs font-medium text-[#777777] hover:text-[#171717]"
                >
                  {pick(category.nameEn, category.nameAr)}
                </Link>
              )}
              <h1 className="mt-1.5 font-editorial text-3xl font-medium text-[#171717] sm:text-4xl">
                {pick(product.nameEn, product.nameAr)}
              </h1>

              <div className="mt-3 flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-semibold text-[#171717]">
                  ${activePrice.toFixed(2)} {t.common.usd}
                </span>
                {product.salePriceUsd && product.salePriceUsd < product.priceUsd && (
                  <span className="text-base text-[#777777] line-through">
                    ${product.priceUsd.toFixed(2)}
                  </span>
                )}
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#444444]">
              {pick(product.descriptionEn, product.descriptionAr)}
            </p>

            {/* Color Selector */}
            <div>
              <p className="mb-2 text-xs font-semibold text-[#171717]">
                {t.product.selectColor}: <span className="font-normal text-[#666666]">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {uniqueColors.map(([colorName, hex]) => {
                  const active = colorName === selectedColor;
                  return (
                    <button
                      key={colorName}
                      type="button"
                      onClick={() => {
                        setSelectedColor(colorName);
                        const match = product.variants.find(
                          (v) => v.color === colorName && v.stock > 0,
                        ) || product.variants.find((v) => v.color === colorName);
                        if (match) setSelectedSize(match.size);
                      }}
                      className={`flex items-center gap-2 border px-3 py-2 text-xs transition-colors ${
                        active
                          ? 'border-[#171717] bg-white font-medium text-[#171717]'
                          : 'border-[#E8E5E0] bg-white/60 text-[#555555] hover:border-[#171717]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: hex }}
                      />
                      <span>{colorName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size Selector */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#171717]">
                  {t.product.selectSize}
                </span>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs text-[#777777] underline hover:text-[#171717]"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  <span>{t.product.sizeGuide}</span>
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {sizesForColor.map((v) => {
                  const active = v.id === selectedVariant?.id;
                  const disabled = v.stock <= 0;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setSelectedSize(v.size);
                        setQuantity(1);
                      }}
                      className={`border py-2.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#171717] bg-[#171717] text-white'
                          : disabled
                            ? 'border-[#E8E5E0] text-[#AAAAAA] line-through cursor-not-allowed'
                            : 'border-[#E8E5E0] bg-white text-[#171717] hover:border-[#171717]'
                      }`}
                    >
                      {v.size}
                    </button>
                  );
                })}
              </div>

              {selectedVariant && (
                <div className="mt-2.5 flex items-center justify-between text-xs text-[#777777] tabular-nums">
                  <span>{t.common.sku}: {selectedVariant.sku}</span>
                  <span>
                    {selectedVariant.stock > 0
                      ? `${selectedVariant.stock} ${t.product.availableUnits}`
                      : t.common.outOfStock}
                  </span>
                </div>
              )}
            </div>

            {/* Quantity & Actions */}
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="inline-flex h-12 items-center justify-between border border-[#E8E5E0] bg-white px-2">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-8 w-8 items-center justify-center text-[#171717]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-medium tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.min(selectedVariant?.stock || 1, q + 1),
                    )
                  }
                  className="flex h-8 w-8 items-center justify-center text-[#171717]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={!selectedVariant || selectedVariant.stock <= 0}
                onClick={() => {
                  if (selectedVariant && selectedVariant.stock > 0) {
                    addToCart(product, selectedVariant, quantity);
                  }
                }}
                className="flex-1 h-12 bg-[#171717] px-6 text-xs font-semibold tracking-wide text-white transition-colors hover:bg-[#2a2a2a] disabled:opacity-40"
              >
                {!selectedVariant || selectedVariant.stock <= 0
                  ? t.common.outOfStock
                  : `${t.common.addToCart} — $${(activePrice * quantity).toFixed(2)}`}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={isWishlisted ? t.product.wishlistSaved : t.product.wishlistAdd}
                className="flex h-12 w-12 items-center justify-center border border-[#E8E5E0] bg-white hover:border-[#171717]"
              >
                <Heart
                  className={`h-4 w-4 ${isWishlisted ? 'fill-[#B69A75] text-[#B69A75]' : 'text-[#171717]'}`}
                />
              </button>
            </div>

            {/* Shipping & Returns Info */}
            <div className="divide-y divide-[#E8E5E0] border-t border-b border-[#E8E5E0]">
              <div className="py-4">
                <h3 className="text-xs font-semibold text-[#171717]">
                  {t.product.shippingInfo}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#666666]">
                  {t.product.shippingDesc}
                </p>
              </div>
              <div className="py-4">
                <h3 className="text-xs font-semibold text-[#171717]">
                  {t.product.returnInfo}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#666666]">
                  {t.product.returnDesc}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-20 border-t border-[#E8E5E0] pt-14">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-editorial text-2xl font-medium text-[#171717]">
              {t.product.reviews} ({reviews.length})
            </h2>
            <div className="mt-6 divide-y divide-[#E8E5E0]">
              {reviews.length === 0 ? (
                <p className="py-6 text-sm text-[#777777]">
                  No reviews yet. Be the first client to share your impression.
                </p>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="py-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-[#B69A75]">
                        {Array.from({ length: r.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs text-[#777777] tabular-nums">
                        {r.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <h4 className="mt-2 text-sm font-semibold text-[#171717]">
                      {r.title}
                    </h4>
                    <p className="mt-1 text-sm text-[#555555]">{r.comment}</p>
                    <p className="mt-2 text-xs text-[#777777]">{r.customerName}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="border border-[#E8E5E0] bg-white p-6">
              <h3 className="font-editorial text-xl font-medium text-[#171717]">
                {t.product.writeReview}
              </h3>
              {revSubmitted ? (
                <div className="mt-4 flex items-center gap-2 text-sm text-[#16A34A]">
                  <Check className="h-4 w-4" />
                  <span>Thank you. Your review has been published.</span>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="mt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={revName}
                      onChange={(e) => setRevName(e.target.value)}
                      placeholder={t.checkout.fullName}
                      className="border border-[#E8E5E0] px-3 py-2 text-xs focus:border-[#171717] focus:outline-none"
                    />
                    <input
                      type="email"
                      required
                      value={revEmail}
                      onChange={(e) => setRevEmail(e.target.value)}
                      placeholder={t.checkout.email}
                      className="border border-[#E8E5E0] px-3 py-2 text-xs focus:border-[#171717] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[#555555]">Rating:</span>
                    <select
                      value={revRating}
                      onChange={(e) => setRevRating(Number(e.target.value))}
                      className="border border-[#E8E5E0] px-2.5 py-1.5 text-xs"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>{n} / 5</option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                    placeholder="Headline"
                    className="w-full border border-[#E8E5E0] px-3 py-2 text-xs focus:border-[#171717] focus:outline-none"
                  />
                  <textarea
                    required
                    rows={3}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="Share fit, fabric, and tailoring details..."
                    className="w-full border border-[#E8E5E0] px-3 py-2 text-xs focus:border-[#171717] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full bg-[#171717] py-2.5 text-xs font-medium text-white hover:bg-[#2a2a2a]"
                  >
                    Submit Review
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-[#E8E5E0] pt-14">
          <h2 className="font-editorial text-3xl font-medium text-[#171717]">
            {t.product.related}
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSizeGuideOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white p-6 border border-[#E8E5E0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E8E5E0] pb-3">
              <h3 className="font-editorial text-2xl font-medium">
                {t.product.sizeGuide}
              </h3>
              <button type="button" onClick={() => setSizeGuideOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <table className="mt-4 w-full text-start text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#E8E5E0] text-[#777777]">
                  <th className="py-2 text-start">Size</th>
                  <th className="py-2 text-start">Chest (cm)</th>
                  <th className="py-2 text-start">Waist (cm)</th>
                  <th className="py-2 text-start">Hip (cm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E5E0]">
                <tr><td className="py-2 font-medium">S</td><td>86–91</td><td>70–75</td><td>92–97</td></tr>
                <tr><td className="py-2 font-medium">M</td><td>92–97</td><td>76–81</td><td>98–103</td></tr>
                <tr><td className="py-2 font-medium">L</td><td>98–104</td><td>82–88</td><td>104–110</td></tr>
                <tr><td className="py-2 font-medium">XL</td><td>105–112</td><td>89–96</td><td>111–118</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
