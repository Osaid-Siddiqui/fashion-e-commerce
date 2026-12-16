import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import type { Product } from '../types/ecommerce.ts';
import { SafeImage } from './SafeImage.tsx';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export function QuickViewModal({ product, onClose }: QuickViewModalProps) {
  const { pick, t } = useLanguage();
  const { addToCart } = useCart();
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');

  useEffect(() => {
    if (!product) return;
    const firstAvailable =
      product.variants.find((v) => v.stock > 0) || product.variants[0];
    setSelectedVariantId(firstAvailable?.id || '');
  }, [product]);

  if (!product) return null;

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ||
    product.variants[0];
  const primaryImage =
    product.images.find((i) => i.isPrimary) || product.images[0];
  const activePrice = product.salePriceUsd ?? product.priceUsd;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative grid w-full max-w-3xl grid-cols-1 overflow-hidden bg-[#FAF9F6] border border-[#E8E5E0] md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="absolute top-4 end-4 z-10 flex h-9 w-9 items-center justify-center bg-white/90 text-[#171717] hover:bg-[#171717] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="aspect-[3/4] bg-[#F2EFE9]">
          <SafeImage
            src={primaryImage?.url}
            alt={pick(product.nameEn, product.nameAr)}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-between p-6 md:p-8">
          <div className="space-y-4">
            <div>
              <h3 className="font-editorial text-2xl font-medium text-[#171717]">
                {pick(product.nameEn, product.nameAr)}
              </h3>
              <div className="mt-2 flex items-baseline gap-2.5 tabular-nums">
                <span className="text-lg font-semibold text-[#171717]">
                  ${activePrice.toFixed(2)} {t.common.usd}
                </span>
                {product.salePriceUsd && product.salePriceUsd < product.priceUsd && (
                  <span className="text-sm text-[#777777] line-through">
                    ${product.priceUsd.toFixed(2)}
                  </span>
                )}
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#555555]">
              {pick(product.descriptionEn, product.descriptionAr)}
            </p>

            <div>
              <p className="mb-2 text-xs font-medium text-[#777777]">
                {t.product.selectSize} / {t.product.selectColor}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {product.variants.map((v) => {
                  const active = v.id === selectedVariant?.id;
                  const disabled = v.stock <= 0;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`flex items-center justify-between border px-3 py-2 text-xs transition-colors ${
                        active
                          ? 'border-[#171717] bg-[#171717] text-white'
                          : disabled
                            ? 'border-[#E8E5E0] text-[#999999] line-through opacity-50 cursor-not-allowed'
                            : 'border-[#E8E5E0] bg-white text-[#171717] hover:border-[#171717]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: v.colorHex }}
                        />
                        <span>{v.size} · {v.color}</span>
                      </span>
                      <span className="tabular-nums text-[11px] opacity-80">
                        {v.stock}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              disabled={!selectedVariant || selectedVariant.stock <= 0}
              onClick={() => {
                if (selectedVariant && selectedVariant.stock > 0) {
                  addToCart(product, selectedVariant, 1);
                  onClose();
                }
              }}
              className="w-full bg-[#171717] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2c2c2c] disabled:opacity-40"
            >
              {!selectedVariant || selectedVariant.stock <= 0
                ? t.common.outOfStock
                : t.common.addToCart}
            </button>
            <Link
              to={`/product/${product.slug}`}
              onClick={onClose}
              className="w-full border border-[#E8E5E0] bg-white px-5 py-2.5 text-center text-sm font-medium text-[#171717] transition-colors hover:border-[#171717]"
            >
              {t.common.viewDetails}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
