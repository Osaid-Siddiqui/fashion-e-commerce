import { CheckCircle2 } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.tsx';
import type { Order } from '../types/ecommerce.ts';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const { t, pick } = useLanguage();
  const order = (location.state as { order?: Order } | null)?.order;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-8">
      <div className="border border-[#E8E5E0] bg-white p-8 sm:p-10">
        <div className="flex items-center gap-3 text-[#16A34A]">
          <CheckCircle2 className="h-7 w-7" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            {order?.paymentMode === 'test_gateway'
              ? 'Test Mode Order Confirmed'
              : 'Order Confirmed'}
          </span>
        </div>

        <h1 className="mt-4 font-editorial text-3xl font-medium text-[#171717] sm:text-4xl">
          {orderNumber || order?.orderNumber}
        </h1>
        <p className="mt-2 text-sm text-[#666666]">
          Thank you{order ? `, ${order.customerName}` : ''}. Your order has been recorded and our atelier team has been notified.
        </p>

        {order && (
          <div className="mt-8 space-y-6 border-t border-[#E8E5E0] pt-6 text-sm">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[#777777]">{t.tracking.destination}</p>
                <p className="mt-1 font-medium text-[#171717]">
                  {order.city}, {order.country}
                </p>
              </div>
              <div>
                <p className="text-[#777777]">{t.tracking.paymentStatus}</p>
                <p className="mt-1 font-medium text-[#171717]">
                  {order.paymentMethod.toUpperCase()} · {order.paymentStatus}
                </p>
              </div>
            </div>

            <ul className="divide-y divide-[#E8E5E0] border-t border-b border-[#E8E5E0]">
              {order.items.map((item) => (
                <li key={item.variantId} className="flex justify-between py-3 text-xs">
                  <span>
                    {pick(item.nameEn, item.nameAr)} ({item.size} / {item.color}) × {item.quantity}
                  </span>
                  <span className="font-semibold tabular-nums">
                    ${item.totalPriceUsd.toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex justify-between font-semibold tabular-nums">
              <span>{t.common.total}</span>
              <span>${order.totalUsd.toFixed(2)} USD</span>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/track-order"
            className="bg-[#171717] px-6 py-3 text-xs font-medium text-white hover:bg-[#2a2a2a]"
          >
            {t.nav.trackOrder}
          </Link>
          <Link
            to="/shop"
            className="border border-[#E8E5E0] px-6 py-3 text-xs font-medium text-[#171717] hover:border-[#171717]"
          >
            {t.common.continueShopping}
          </Link>
        </div>
      </div>
    </div>
  );
}
