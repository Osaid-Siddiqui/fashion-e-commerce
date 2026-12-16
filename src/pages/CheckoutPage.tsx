import { zodResolver } from '@hookform/resolvers/zod';
import { CreditCard, ShieldCheck, Smartphone, Truck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { SafeImage } from '../components/SafeImage.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useCart } from '../context/CartContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useStorefront } from '../context/StorefrontContext.tsx';
import type { PaymentMethod, ShippingZone } from '../types/ecommerce.ts';

const COUNTRIES = [
  'Pakistan',
  'United Arab Emirates',
  'Saudi Arabia',
  'Qatar',
  'Kuwait',
  'Bahrain',
  'Oman',
  'United Kingdom',
  'United States',
  'Canada',
  'France',
  'Germany',
  'Italy',
  'Other International',
];

const checkoutSchema = z.object({
  customerName: z.string().min(2, 'Full name is required'),
  customerEmail: z.string().email('Valid email address is required'),
  customerPhone: z.string().min(6, 'Phone number is required'),
  country: z.string().min(2, 'Destination country is required'),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State / Emirate / Province is required'),
  address: z.string().min(5, 'Street address is required'),
  postalCode: z.string().min(2, 'Postal code is required'),
  instructions: z.string().optional(),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

interface ShippingCalcResult {
  zone: ShippingZone;
  shippingCostUsd: number;
  qualifiesFree: boolean;
  codAvailable: boolean;
  deliveryType: 'pakistan' | 'international';
}

export function CheckoutPage() {
  const { items, subtotalUsd, discountUsd, appliedCoupon, clearCart } = useCart();
  const { customer, customerFetch } = useAuth();
  const { settings, refreshStorefront } = useStorefront();
  const { pick, t } = useLanguage();
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [shippingInfo, setShippingInfo] = useState<ShippingCalcResult | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const clientOrderKey = useMemo(
    () => `ord_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    [],
  );

  const defaultAddr = customer?.addresses.find((a) => a.isDefault) || customer?.addresses[0];

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customerName: customer?.name || '',
      customerEmail: customer?.email || '',
      customerPhone: defaultAddr?.phone || customer?.phone || '',
      country: defaultAddr?.country || 'United Arab Emirates',
      city: defaultAddr?.city || '',
      state: defaultAddr?.state || '',
      address: defaultAddr?.address || '',
      postalCode: defaultAddr?.postalCode || '',
      instructions: '',
    },
  });

  const watchedCountry = watch('country');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/shipping/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: watchedCountry || 'Pakistan', subtotalUsd }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: ShippingCalcResult | null) => {
        if (!cancelled && json) {
          setShippingInfo(json);
          if (!json.codAvailable && paymentMethod === 'cod') {
            setPaymentMethod('card');
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [watchedCountry, subtotalUsd, paymentMethod]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-editorial text-3xl text-[#171717]">{t.checkout.title}</h1>
        <p className="mt-3 text-sm text-[#777777]">{t.cart.empty}</p>
        <Link
          to="/shop"
          className="mt-6 inline-block bg-[#171717] px-6 py-3 text-xs font-medium text-white"
        >
          {t.common.continueShopping}
        </Link>
      </div>
    );
  }

  const shippingCostUsd = shippingInfo ? shippingInfo.shippingCostUsd : 0;
  const finalTotalUsd = Math.max(
    0,
    Number((subtotalUsd - discountUsd + shippingCostUsd).toFixed(2)),
  );
  const isLiveGateway = settings?.paymentGatewayMode === 'live';

  const onSubmit = async (values: CheckoutFormValues) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload = {
        ...values,
        clientOrderKey,
        couponCode: appliedCoupon?.code || null,
        paymentMethod,
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
        })),
      };
      const res = await customerFetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitError(json.error || 'Could not complete order.');
        return;
      }
      clearCart();
      await refreshStorefront();
      navigate(`/order-confirmation/${json.order.orderNumber}`, {
        state: { order: json.order },
      });
    } catch {
      setSubmitError('Network error while placing your order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8">
      <div className="border-b border-[#E8E5E0] pb-6">
        <h1 className="font-editorial text-4xl font-medium text-[#171717]">
          {t.checkout.title}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12"
      >
        {/* Left: Customer, Shipping & Payment */}
        <div className="space-y-10 lg:col-span-7">
          {/* Contact & Address */}
          <section className="border border-[#E8E5E0] bg-white p-6 sm:p-8">
            <h2 className="font-editorial text-2xl font-medium text-[#171717]">
              {t.checkout.contactInfo}
            </h2>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#444444] mb-1.5">
                  {t.checkout.fullName}
                </label>
                <input
                  {...register('customerName')}
                  className="w-full border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
                />
                {errors.customerName && (
                  <p className="mt-1 text-xs text-red-600">{errors.customerName.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#444444] mb-1.5">
                  {t.checkout.email}
                </label>
                <input
                  type="email"
                  {...register('customerEmail')}
                  className="w-full border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
                />
                {errors.customerEmail && (
                  <p className="mt-1 text-xs text-red-600">{errors.customerEmail.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#444444] mb-1.5">
                  {t.checkout.phone}
                </label>
                <input
                  {...register('customerPhone')}
                  className="w-full border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
                />
                {errors.customerPhone && (
                  <p className="mt-1 text-xs text-red-600">{errors.customerPhone.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#444444] mb-1.5">
                  {t.checkout.country}
                </label>
                <select
                  {...register('country')}
                  className="w-full border border-[#E8E5E0] bg-white px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#444444] mb-1.5">
                  {t.checkout.city}
                </label>
                <input
                  {...register('city')}
                  className="w-full border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
                />
                {errors.city && (
                  <p className="mt-1 text-xs text-red-600">{errors.city.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#444444] mb-1.5">
                  {t.checkout.state}
                </label>
                <input
                  {...register('state')}
                  className="w-full border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
                />
                {errors.state && (
                  <p className="mt-1 text-xs text-red-600">{errors.state.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#444444] mb-1.5">
                  {t.checkout.postalCode}
                </label>
                <input
                  {...register('postalCode')}
                  className="w-full border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
                />
                {errors.postalCode && (
                  <p className="mt-1 text-xs text-red-600">{errors.postalCode.message}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#444444] mb-1.5">
                  {t.checkout.address}
                </label>
                <input
                  {...register('address')}
                  className="w-full border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
                />
                {errors.address && (
                  <p className="mt-1 text-xs text-red-600">{errors.address.message}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#444444] mb-1.5">
                  {t.checkout.instructions}
                </label>
                <textarea
                  rows={2}
                  {...register('instructions')}
                  className="w-full border border-[#E8E5E0] px-3.5 py-2 text-sm focus:border-[#171717] focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Delivery Zone Confirmation */}
          {shippingInfo && (
            <section className="border border-[#E8E5E0] bg-white p-6 sm:p-8">
              <div className="flex items-center gap-2.5">
                <Truck className="h-4 w-4 text-[#B69A75]" />
                <h2 className="font-editorial text-2xl font-medium text-[#171717]">
                  {t.checkout.deliveryMethod}
                </h2>
              </div>

              <div className="mt-4 flex flex-col justify-between gap-3 border border-[#E8E5E0] bg-[#FAF9F6] p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-[#171717]">
                    {shippingInfo.deliveryType === 'pakistan'
                      ? t.checkout.pakistanDelivery
                      : t.checkout.internationalDelivery}{' '}
                    — {pick(shippingInfo.zone.nameEn, shippingInfo.zone.nameAr)}
                  </p>
                  <p className="mt-1 text-xs text-[#666666]">
                    {t.tracking.estimatedDelivery}:{' '}
                    {pick(shippingInfo.zone.estimatedDaysEn, shippingInfo.zone.estimatedDaysAr)}
                  </p>
                </div>
                <div className="text-sm font-semibold text-[#171717] tabular-nums">
                  {shippingInfo.shippingCostUsd === 0
                    ? t.common.free
                    : `$${shippingInfo.shippingCostUsd.toFixed(2)} ${t.common.usd}`}
                </div>
              </div>

              {shippingInfo.deliveryType === 'international' && settings && (
                <p className="mt-3 text-xs leading-relaxed text-[#777777]">
                  <strong className="text-[#171717]">{t.checkout.customsNoteTitle}:</strong>{' '}
                  {pick(settings.customsNoteEn, settings.customsNoteAr)}
                </p>
              )}
            </section>
          )}

          {/* Payment Method Selection */}
          <section className="border border-[#E8E5E0] bg-white p-6 sm:p-8">
            <h2 className="font-editorial text-2xl font-medium text-[#171717]">
              {t.checkout.paymentMethod}
            </h2>

            {!isLiveGateway && (
              <div className="mt-3 flex items-center gap-2 border border-[#B69A75]/40 bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#555555]">
                <ShieldCheck className="h-4 w-4 text-[#B69A75] shrink-0" />
                <span>{t.checkout.testModeBadge}</span>
              </div>
            )}

            <div className="mt-5 space-y-3">
              {/* Cash on Delivery */}
              <label
                className={`flex items-start gap-3 border p-4 cursor-pointer transition-colors ${
                  !shippingInfo?.codAvailable
                    ? 'border-[#E8E5E0] bg-[#F6F4EF] opacity-60 cursor-not-allowed'
                    : paymentMethod === 'cod'
                      ? 'border-[#171717] bg-[#FAF9F6]'
                      : 'border-[#E8E5E0] hover:border-[#171717]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod'}
                  disabled={!shippingInfo?.codAvailable}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1 accent-[#171717]"
                />
                <div className="flex-1">
                  <div className="text-sm font-semibold text-[#171717]">
                    {t.checkout.cod}
                  </div>
                  <p className="mt-0.5 text-xs text-[#666666]">
                    {shippingInfo?.codAvailable
                      ? t.checkout.codDesc
                      : t.checkout.codUnavailable}
                  </p>
                </div>
              </label>

              {/* International Card */}
              <label
                className={`flex items-start gap-3 border p-4 cursor-pointer transition-colors ${
                  paymentMethod === 'card'
                    ? 'border-[#171717] bg-[#FAF9F6]'
                    : 'border-[#E8E5E0] hover:border-[#171717]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'card'}
                  onChange={() => setPaymentMethod('card')}
                  className="mt-1 accent-[#171717]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#171717]">
                    <CreditCard className="h-4 w-4 text-[#B69A75]" />
                    <span>{t.checkout.card}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#666666]">
                    Visa · Mastercard · American Express (USD)
                  </p>
                </div>
              </label>

              {/* Apple Pay */}
              <label
                className={`flex items-start gap-3 border p-4 cursor-pointer transition-colors ${
                  paymentMethod === 'apple_pay'
                    ? 'border-[#171717] bg-[#FAF9F6]'
                    : 'border-[#E8E5E0] hover:border-[#171717]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'apple_pay'}
                  onChange={() => setPaymentMethod('apple_pay')}
                  className="mt-1 accent-[#171717]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#171717]">
                    <Smartphone className="h-4 w-4 text-[#171717]" />
                    <span>{t.checkout.applePay}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#666666]">
                    Express USD settlement via Apple Wallet
                  </p>
                </div>
              </label>

              {/* Google Pay */}
              <label
                className={`flex items-start gap-3 border p-4 cursor-pointer transition-colors ${
                  paymentMethod === 'google_pay'
                    ? 'border-[#171717] bg-[#FAF9F6]'
                    : 'border-[#E8E5E0] hover:border-[#171717]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'google_pay'}
                  onChange={() => setPaymentMethod('google_pay')}
                  className="mt-1 accent-[#171717]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#171717]">
                    <Smartphone className="h-4 w-4 text-[#B69A75]" />
                    <span>{t.checkout.googlePay}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#666666]">
                    Express USD settlement via Google Pay
                  </p>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 border border-[#E8E5E0] bg-white p-6 sm:p-8 space-y-6">
            <h2 className="font-editorial text-2xl font-medium text-[#171717]">
              {t.checkout.orderSummary}
            </h2>

            <ul className="divide-y divide-[#E8E5E0]">
              {items.map((item) => (
                <li key={item.variantId} className="flex gap-3 py-3">
                  <div className="h-16 w-14 shrink-0 overflow-hidden bg-[#F2EFE9]">
                    <SafeImage
                      src={item.image}
                      alt={pick(item.nameEn, item.nameAr)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1 text-xs">
                    <p className="font-medium text-[#171717]">
                      {pick(item.nameEn, item.nameAr)}
                    </p>
                    <p className="mt-0.5 text-[#777777]">
                      {item.size} · {item.color} × {item.quantity}
                    </p>
                  </div>
                  <div className="text-xs font-semibold text-[#171717] tabular-nums">
                    ${(item.unitPriceUsd * item.quantity).toFixed(2)}
                  </div>
                </li>
              ))}
            </ul>

            <div className="space-y-2.5 border-t border-[#E8E5E0] pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[#777777]">{t.common.subtotal}</span>
                <span className="tabular-nums">${subtotalUsd.toFixed(2)}</span>
              </div>
              {discountUsd > 0 && (
                <div className="flex justify-between text-[#16A34A]">
                  <span>{t.common.discount}</span>
                  <span className="tabular-nums">-${discountUsd.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#777777]">{t.common.shipping}</span>
                <span className="tabular-nums">
                  {shippingCostUsd === 0 ? t.common.free : `$${shippingCostUsd.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#E8E5E0] pt-3 text-base font-semibold">
                <span>{t.common.total}</span>
                <span className="tabular-nums">
                  ${finalTotalUsd.toFixed(2)} {t.common.usd}
                </span>
              </div>
            </div>

            {submitError && (
              <div className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#171717] py-4 text-xs font-semibold tracking-wide text-white transition-colors hover:bg-[#2a2a2a] disabled:opacity-50"
            >
              {submitting
                ? t.checkout.processing
                : `${t.checkout.placeOrder} — $${finalTotalUsd.toFixed(2)} USD`}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
