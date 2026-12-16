import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { SafeImage } from './SafeImage.tsx';

export function CartDrawer() {
  const {
    items,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeItem,
    subtotalUsd,
  } = useCart();
  const { pick, t } = useLanguage();

  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
      <div
        className="flex h-full w-full max-w-md flex-col bg-[#FAF9F6] border-s border-[#E8E5E0] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E8E5E0] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#171717]" />
            <h2 className="font-editorial text-xl font-medium text-[#171717]">
              {t.cart.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label={t.common.close}
            className="flex h-9 w-9 items-center justify-center text-[#555555] hover:text-[#171717]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="text-sm text-[#777777]">{t.cart.empty}</p>
              <Link
                to="/shop"
                onClick={() => setDrawerOpen(false)}
                className="mt-4 bg-[#171717] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#2a2a2a]"
              >
                {t.common.continueShopping}
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#E8E5E0]">
              {items.map((item) => (
                <li key={item.variantId} className="flex gap-4 py-4">
                  <Link
                    to={`/product/${item.slug}`}
                    onClick={() => setDrawerOpen(false)}
                    className="h-24 w-20 shrink-0 overflow-hidden bg-[#F2EFE9]"
                  >
                    <SafeImage
                      src={item.image}
                      alt={pick(item.nameEn, item.nameAr)}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={() => setDrawerOpen(false)}
                          className="text-sm font-medium text-[#171717] hover:text-[#B69A75]"
                        >
                          {pick(item.nameEn, item.nameAr)}
                        </Link>
                        <p className="mt-0.5 text-xs text-[#777777]">
                          {item.size} · {item.color}
                        </p>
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

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E8E5E0] bg-white">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                          className="flex h-7 w-7 items-center justify-center text-[#171717] hover:bg-[#F2EFE9]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center text-xs tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                          className="flex h-7 w-7 items-center justify-center text-[#171717] hover:bg-[#F2EFE9]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#171717] tabular-nums">
                        ${(item.unitPriceUsd * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#E8E5E0] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#777777]">{t.common.subtotal}</span>
              <span className="text-base font-semibold text-[#171717] tabular-nums">
                ${subtotalUsd.toFixed(2)} {t.common.usd}
              </span>
            </div>
            <p className="text-xs text-[#777777]">{t.cart.shippingCalcNote}</p>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/cart"
                onClick={() => setDrawerOpen(false)}
                className="border border-[#171717] px-4 py-2.5 text-center text-xs font-medium text-[#171717] hover:bg-[#FAF9F6]"
              >
                {t.cart.title}
              </Link>
              <Link
                to="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="bg-[#171717] px-4 py-2.5 text-center text-xs font-medium text-white hover:bg-[#2a2a2a]"
              >
                {t.cart.proceedCheckout}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
