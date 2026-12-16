import { Check, Package, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useLanguage } from '../context/LanguageContext.tsx';
import type { Order, OrderStatus } from '../types/ecommerce.ts';

const STANDARD_STAGES: OrderStatus[] = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Dispatched',
  'In Transit',
  'Out for Delivery',
  'Delivered',
];

export function TrackOrderPage() {
  const { t, pick } = useLanguage();
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber, email }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(json.error || 'Order not found.');
        return;
      }
      setOrder(json.order);
    } catch {
      setError('Unable to look up shipment.');
    } finally {
      setLoading(false);
    }
  };

  const activeStageIndex = order
    ? STANDARD_STAGES.indexOf(order.orderStatus)
    : -1;
  const isException =
    order && ['Cancelled', 'On Hold', 'Returned'].includes(order.orderStatus);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-8">
      <div className="border-b border-[#E8E5E0] pb-6">
        <h1 className="font-editorial text-4xl font-medium text-[#171717]">
          {t.tracking.title}
        </h1>
        <p className="mt-2 text-sm text-[#777777]">{t.tracking.subtitle}</p>
      </div>

      <form
        onSubmit={handleTrack}
        className="mt-8 grid grid-cols-1 gap-4 border border-[#E8E5E0] bg-white p-6 sm:grid-cols-12 sm:items-end"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium text-[#444444] mb-1.5">
            {t.tracking.orderIdLabel}
          </label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder={t.tracking.orderIdPlaceholder}
            className="w-full border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-xs font-medium text-[#444444] mb-1.5">
            {t.tracking.emailLabel}
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.tracking.emailPlaceholder}
            className="w-full border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 bg-[#171717] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2a2a2a] whitespace-nowrap"
          >
            <Search className="h-3.5 w-3.5" />
            <span>{t.tracking.trackButton}</span>
          </button>
        </div>
      </form>

      <p className="mt-3 text-xs text-[#777777]">
        Demo tracking lookup: Order <code className="font-mono">MQ-2026-1002</code> · Email{' '}
        <code className="font-mono">zainab@example.pk</code>
      </p>

      {error && (
        <div className="mt-6 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {order && (
        <div className="mt-8 space-y-8 border border-[#E8E5E0] bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E8E5E0] pb-6 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#777777]">
                <Package className="h-4 w-4 text-[#B69A75]" />
                <span>{order.createdAt.slice(0, 10)}</span>
              </div>
              <h2 className="mt-1 font-editorial text-3xl font-medium text-[#171717]">
                {order.orderNumber}
              </h2>
            </div>
            <div className="text-start sm:text-end">
              <span className="text-xs text-[#777777]">{t.common.total}</span>
              <p className="text-xl font-semibold text-[#171717] tabular-nums">
                ${order.totalUsd.toFixed(2)} USD
              </p>
            </div>
          </div>

          {/* Metadata grid */}
          <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="text-[#777777]">{t.tracking.paymentStatus}</span>
              <p className="mt-1 font-semibold text-[#171717]">
                {order.paymentStatus} ({order.paymentMethod.toUpperCase()})
              </p>
            </div>
            <div>
              <span className="text-[#777777]">{t.tracking.destination}</span>
              <p className="mt-1 font-semibold text-[#171717]">
                {order.city}, {order.country}
              </p>
            </div>
            <div>
              <span className="text-[#777777]">{t.tracking.carrier}</span>
              <p className="mt-1 font-semibold text-[#171717]">
                {order.shippingProvider || t.tracking.awaitingDispatch}
              </p>
            </div>
            <div>
              <span className="text-[#777777]">{t.tracking.trackingNumber}</span>
              <p className="mt-1 font-mono font-semibold text-[#171717]">
                {order.trackingNumber || '—'}
              </p>
            </div>
          </div>

          {/* 8-Stage Timeline */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#777777]">
              {t.tracking.statusTimeline}
            </h3>

            {isException ? (
              <div className="mt-4 border border-amber-300 bg-amber-50 p-4 text-sm font-medium text-amber-900">
                Current Order Status: {order.orderStatus}
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {STANDARD_STAGES.map((stage, idx) => {
                  const completed = activeStageIndex >= idx;
                  const current = activeStageIndex === idx;
                  return (
                    <div
                      key={stage}
                      className={`border p-3 text-xs ${
                        current
                          ? 'border-[#171717] bg-[#171717] text-white'
                          : completed
                            ? 'border-[#B69A75] bg-[#FAF9F6] text-[#171717]'
                            : 'border-[#E8E5E0] text-[#999999]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="tabular-nums">0{idx + 1}</span>
                        {completed && <Check className="h-3.5 w-3.5" />}
                      </div>
                      <p className="mt-2 font-medium">{stage}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Ordered Items */}
          <div className="border-t border-[#E8E5E0] pt-6">
            <ul className="divide-y divide-[#E8E5E0]">
              {order.items.map((item) => (
                <li key={item.variantId} className="flex justify-between py-3 text-xs">
                  <span>
                    {pick(item.nameEn, item.nameAr)} · {item.size} · {item.color} × {item.quantity}
                  </span>
                  <span className="font-semibold tabular-nums">
                    ${item.totalPriceUsd.toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
