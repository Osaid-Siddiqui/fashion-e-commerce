import { Minus, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { SafeImage } from '../components/SafeImage.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';

export function CartPage() {
  const {
    items,
    updateQuantity,
    removeItem,
    subtotalUsd,
    discountUsd,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const { pick, t } = useLanguage();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  const handleCoupon = async (e: FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    setCouponError(null);
    const res = await applyCoupon(couponInput.trim());
    if (!res.ok) {
      setCouponError(res.error || 'Invalid coupon');
    } else {
      setCouponInput('');
    }
    setApplying(false);
  };

  const estimatedTotal = Math.max(0, subtotalUsd - discountUsd);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8">
      <div className="border-b border-[#E8E5E0] pb-6">
        <h1 className="font-editorial text-4xl font-medium text-[#171717]">
          {t.cart.title}
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="mt-12 border border-[#E8E5E0] bg-white py-20 text-center">
          <p className="text-sm text-[#777777]">{t.cart.empty}</p>
          <Link
            to="/shop"
            className="mt-5 inline-block bg-[#171717] px-6 py-3 text-xs font-medium text-white hover:bg-[#2a2a2a]"
          >
            {t.common.continueShopping}
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <ul className="divide-y divide-[#E8E5E0] border-t border-b border-[#E8E5E0] bg-white px-6">
              {items.map((item) => (
                <li
                  key={item.variantId}
                  className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center"
                >
                  <Link
                    to={`/product/${item.slug}`}
                    className="h-28 w-24 shrink-0 overflow-hidden bg-[#F2EFE9]"
                  >
                    <SafeImage
                      src={item.image}
                      alt={pick(item.nameEn, item.nameAr)}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex-1">
                    <Link
                      to={`/product/${item.slug}`}
                      className="font-editorial text-xl font-medium text-[#171717] hover:text-[#B69A75]"
                    >
                      {pick(item.nameEn, item.nameAr)}
                    </Link>
                    <p className="mt-1 text-xs text-[#777777]">
                      {t.common.size}: {item.size} · {t.common.color}: {item.color} · {t.common.sku}: {item.sku}
                    </p>
                    <p className="mt-1.5 text-sm font-medium text-[#171717] tabular-nums">
                      ${item.unitPriceUsd.toFixed(2)} {t.common.usd}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-6 sm:justify-end">
                    <div className="inline-flex items-center border border-[#E8E5E0]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                        className="flex h-9 w-9 items-center justify-center hover:bg-[#FAF9F6]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-10 text-center text-xs tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        className="flex h-9 w-9 items-center justify-center hover:bg-[#FAF9F6]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="w-24 text-end text-sm font-semibold text-[#171717] tabular-nums">
                      ${(item.unitPriceUsd * item.quantity).toFixed(2)}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      aria-label={t.common.remove}
                      className="text-[#777777] hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-4">
            <div className="border border-[#E8E5E0] bg-white p-6 space-y-5">
              <h2 className="font-editorial text-2xl font-medium text-[#171717]">
                {t.checkout.orderSummary}
              </h2>

              <form onSubmit={handleCoupon} className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder={t.cart.couponPlaceholder}
                    className="flex-1 border border-[#E8E5E0] px-3 py-2 text-xs focus:border-[#171717] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={applying}
                    className="border border-[#171717] px-4 py-2 text-xs font-medium text-[#171717] hover:bg-[#171717] hover:text-white"
                  >
                    {t.common.apply}
                  </button>
                </div>
                {couponError && (
                  <p className="text-xs text-red-600">{couponError}</p>
                )}
                {appliedCoupon && (
                  <div className="flex items-center justify-between text-xs text-[#16A34A]">
                    <span>
                      {appliedCoupon.code} ({appliedCoupon.type === 'percentage' ? `${appliedCoupon.value}%` : `$${appliedCoupon.value}`})
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="underline text-[#777777]"
                    >
                      {t.common.remove}
                    </button>
                  </div>
                )}
              </form>

              <div className="space-y-2.5 border-t border-[#E8E5E0] pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#777777]">{t.common.subtotal}</span>
                  <span className="font-medium tabular-nums">
                    ${subtotalUsd.toFixed(2)} {t.common.usd}
                  </span>
                </div>
                {discountUsd > 0 && (
                  <div className="flex justify-between text-[#16A34A]">
                    <span>{t.common.discount}</span>
                    <span className="tabular-nums">-${discountUsd.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#E8E5E0] pt-3 text-base font-semibold">
                  <span>{t.common.total}</span>
                  <span className="tabular-nums">
                    ${estimatedTotal.toFixed(2)} {t.common.usd}
                  </span>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#777777]">
                {t.cart.shippingCalcNote}
              </p>

              <Link
                to="/checkout"
                className="block w-full bg-[#171717] py-3.5 text-center text-xs font-semibold tracking-wide text-white hover:bg-[#2a2a2a]"
              >
                {t.cart.proceedCheckout}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
