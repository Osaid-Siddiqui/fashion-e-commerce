import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext.tsx';
import type {
  InventoryTransaction,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  ShippingZone,
} from '../../types/ecommerce.ts';

const ALL_ORDER_STATUSES: OrderStatus[] = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Dispatched',
  'In Transit',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'On Hold',
  'Returned',
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  'Pending',
  'Paid',
  'Failed',
  'Refunded',
  'Partially Refunded',
];

// ==================== ORDERS VIEW ====================
export function AdminOrdersView({
  orders,
  onReload,
}: {
  orders: Order[];
  onReload: () => Promise<void>;
}) {
  const { adminFetch } = useAuth();
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [editStatus, setEditStatus] = useState<OrderStatus>('Order Placed');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [shippingProvider, setShippingProvider] = useState('');
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState('');

  const openOrder = (order: Order) => {
    setSelectedOrder(order);
    setEditStatus(order.orderStatus);
    setTrackingNumber(order.trackingNumber || '');
    setShippingProvider(order.shippingProvider || '');
    setEstimatedDeliveryDate(order.estimatedDeliveryDate || '');
  };

  const handleSaveOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    await adminFetch(`/api/admin/orders/${selectedOrder.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        orderStatus: editStatus,
        trackingNumber,
        shippingProvider,
        estimatedDeliveryDate,
      }),
    });
    setSelectedOrder(null);
    await onReload();
  };

  const filtered = orders.filter((o) =>
    statusFilter === 'all' ? true : o.orderStatus === statusFilter,
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-xl font-semibold text-[#171717]">
          Orders ({orders.length})
        </h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-[#E8E5E0] bg-white px-3 py-2 text-xs"
        >
          <option value="all">All Statuses</option>
          {ALL_ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto border border-[#E8E5E0] bg-white">
        <table className="w-full text-start text-xs">
          <thead>
            <tr className="border-b border-[#E8E5E0] bg-[#FAF9F6] text-[#777777]">
              <th className="p-3 text-start">Order ID</th>
              <th className="p-3 text-start">Customer</th>
              <th className="p-3 text-start">Destination</th>
              <th className="p-3 text-start">Payment</th>
              <th className="p-3 text-start">Status</th>
              <th className="p-3 text-end">Total (USD)</th>
              <th className="p-3 text-end">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E5E0]">
            {filtered.map((o) => (
              <tr key={o.id} className="hover:bg-[#FAF9F6]">
                <td className="p-3 font-mono font-medium">{o.orderNumber}</td>
                <td className="p-3">
                  <p className="font-medium text-[#171717]">{o.customerName}</p>
                  <p className="text-[11px] text-[#777777]">{o.customerEmail}</p>
                </td>
                <td className="p-3">{o.city}, {o.country}</td>
                <td className="p-3">
                  {o.paymentMethod.toUpperCase()} · {o.paymentStatus}
                </td>
                <td className="p-3 font-medium">{o.orderStatus}</td>
                <td className="p-3 text-end font-semibold tabular-nums">
                  ${o.totalUsd.toFixed(2)}
                </td>
                <td className="p-3 text-end">
                  <button
                    type="button"
                    onClick={() => openOrder(o)}
                    className="border border-[#171717] px-3 py-1 text-[11px] font-medium hover:bg-[#171717] hover:text-white"
                  >
                    Update
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveOrder}
            className="w-full max-w-2xl border border-[#E8E5E0] bg-white p-6 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#E8E5E0] pb-3">
              <h2 className="font-editorial text-2xl font-medium">
                {selectedOrder.orderNumber}
              </h2>
              <button type="button" onClick={() => setSelectedOrder(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs bg-[#FAF9F6] p-4 border border-[#E8E5E0]">
              <div>
                <p className="font-semibold text-[#171717]">{selectedOrder.customerName}</p>
                <p>{selectedOrder.customerEmail}</p>
                <p>{selectedOrder.customerPhone}</p>
              </div>
              <div>
                <p className="font-semibold text-[#171717]">Delivery Address</p>
                <p>{selectedOrder.address}</p>
                <p>{selectedOrder.city}, {selectedOrder.state} {selectedOrder.postalCode}</p>
                <p>{selectedOrder.country}</p>
              </div>
            </div>

            <ul className="divide-y divide-[#E8E5E0] text-xs border-y border-[#E8E5E0]">
              {selectedOrder.items.map((it) => (
                <li key={it.variantId} className="flex justify-between py-2.5">
                  <span>{it.nameEn} ({it.size}/{it.color}) × {it.quantity}</span>
                  <span className="font-semibold tabular-nums">${it.totalPriceUsd.toFixed(2)}</span>
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium mb-1">Order Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                  className="w-full border border-[#E8E5E0] bg-white px-3 py-2 text-xs"
                >
                  {ALL_ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Shipping Provider</label>
                <input
                  value={shippingProvider}
                  onChange={(e) => setShippingProvider(e.target.value)}
                  placeholder="e.g. DHL Express, Aramex, TCS"
                  className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Tracking Number</label>
                <input
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="Carrier tracking code"
                  className="w-full border border-[#E8E5E0] px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Estimated Delivery Date</label>
                <input
                  type="date"
                  value={estimatedDeliveryDate}
                  onChange={(e) => setEstimatedDeliveryDate(e.target.value)}
                  className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="border border-[#E8E5E0] px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#171717] px-5 py-2 text-xs font-semibold text-white"
              >
                Save Order &amp; Tracking
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ==================== CUSTOMERS VIEW ====================
export function AdminCustomersView({
  customers,
}: {
  customers: Array<{
    id: string;
    name: string;
    email: string;
    phone: string;
    country: string;
    ordersCount: number;
    totalSpentUsd: number;
    lastOrderAt: string;
    registered: boolean;
  }>;
}) {
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold text-[#171717]">
        Customers ({customers.length})
      </h1>
      <div className="overflow-x-auto border border-[#E8E5E0] bg-white">
        <table className="w-full text-start text-xs">
          <thead>
            <tr className="border-b border-[#E8E5E0] bg-[#FAF9F6] text-[#777777]">
              <th className="p-3 text-start">Customer</th>
              <th className="p-3 text-start">Phone</th>
              <th className="p-3 text-start">Country</th>
              <th className="p-3 text-start">Account Type</th>
              <th className="p-3 text-end">Orders</th>
              <th className="p-3 text-end">Total Spent (USD)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E5E0]">
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-[#FAF9F6]">
                <td className="p-3">
                  <p className="font-medium text-[#171717]">{c.name}</p>
                  <p className="text-[11px] text-[#777777]">{c.email}</p>
                </td>
                <td className="p-3 tabular-nums">{c.phone || '—'}</td>
                <td className="p-3">{c.country}</td>
                <td className="p-3">{c.registered ? 'Registered' : 'Guest Checkout'}</td>
                <td className="p-3 text-end tabular-nums">{c.ordersCount}</td>
                <td className="p-3 text-end font-semibold tabular-nums">
                  ${c.totalSpentUsd.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ==================== INVENTORY VIEW ====================
export function AdminInventoryView({
  products,
  transactions,
  onReload,
}: {
  products: Product[];
  transactions: InventoryTransaction[];
  onReload: () => Promise<void>;
}) {
  const { adminFetch } = useAuth();
  const [adjusting, setAdjusting] = useState<{
    productId: string;
    variantId: string;
    sku: string;
    current: number;
  } | null>(null);
  const [newStock, setNewStock] = useState(0);
  const [reason, setReason] = useState('Atelier restock');

  const handleAdjust = async (e: FormEvent) => {
    e.preventDefault();
    if (!adjusting) return;
    await adminFetch('/api/admin/inventory/adjust', {
      method: 'POST',
      body: JSON.stringify({
        productId: adjusting.productId,
        variantId: adjusting.variantId,
        newStock: Number(newStock),
        reason,
      }),
    });
    setAdjusting(null);
    await onReload();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-[#171717]">
        Inventory &amp; Stock Ledger
      </h1>

      <div className="overflow-x-auto border border-[#E8E5E0] bg-white">
        <table className="w-full text-start text-xs">
          <thead>
            <tr className="border-b border-[#E8E5E0] bg-[#FAF9F6] text-[#777777]">
              <th className="p-3 text-start">SKU</th>
              <th className="p-3 text-start">Product</th>
              <th className="p-3 text-start">Variant</th>
              <th className="p-3 text-end">Available</th>
              <th className="p-3 text-end">Reserved</th>
              <th className="p-3 text-end">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E5E0]">
            {products.flatMap((p) =>
              p.variants.map((v) => (
                <tr key={v.id} className="hover:bg-[#FAF9F6]">
                  <td className="p-3 font-mono">{v.sku}</td>
                  <td className="p-3 font-medium">{p.nameEn}</td>
                  <td className="p-3">{v.size} · {v.color}</td>
                  <td
                    className={`p-3 text-end font-semibold tabular-nums ${
                      v.stock === 0 ? 'text-red-600' : v.stock <= 5 ? 'text-amber-700' : ''
                    }`}
                  >
                    {v.stock}
                  </td>
                  <td className="p-3 text-end tabular-nums text-[#777777]">{v.reserved}</td>
                  <td className="p-3 text-end">
                    <button
                      type="button"
                      onClick={() => {
                        setAdjusting({
                          productId: p.id,
                          variantId: v.id,
                          sku: v.sku,
                          current: v.stock,
                        });
                        setNewStock(v.stock);
                      }}
                      className="border border-[#171717] px-3 py-1 text-[11px] font-medium"
                    >
                      Adjust
                    </button>
                  </td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>

      <div className="border border-[#E8E5E0] bg-white p-5">
        <h2 className="text-sm font-semibold text-[#171717] mb-3">
          Recent Stock Transactions
        </h2>
        <ul className="divide-y divide-[#E8E5E0] text-xs">
          {transactions.slice(0, 12).map((tx) => (
            <li key={tx.id} className="flex items-center justify-between py-2.5">
              <div>
                <span className="font-mono font-medium">{tx.sku}</span>
                <span className="ms-2 text-[#555555]">{tx.reason}</span>
              </div>
              <div className="flex items-center gap-4 tabular-nums">
                <span className={tx.delta >= 0 ? 'text-[#16A34A]' : 'text-red-600'}>
                  {tx.delta >= 0 ? `+${tx.delta}` : tx.delta}
                </span>
                <span className="text-[#777777]">{tx.createdAt.slice(0, 10)}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {adjusting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleAdjust}
            className="w-full max-w-sm border border-[#E8E5E0] bg-white p-6 space-y-4"
          >
            <h3 className="font-editorial text-xl font-medium">
              Adjust Stock: {adjusting.sku}
            </h3>
            <div>
              <label className="block text-xs font-medium mb-1">New Available Stock</label>
              <input
                type="number"
                min={0}
                value={newStock}
                onChange={(e) => setNewStock(Number(e.target.value))}
                className="w-full border border-[#E8E5E0] px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Reason</label>
              <input
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdjusting(null)}
                className="border border-[#E8E5E0] px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#171717] px-5 py-2 text-xs font-semibold text-white"
              >
                Save Stock
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ==================== SHIPPING ZONES VIEW ====================
export function AdminShippingView({
  zones,
  onReload,
}: {
  zones: ShippingZone[];
  onReload: () => Promise<void>;
}) {
  const { adminFetch } = useAuth();
  const [nameEn, setNameEn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [countriesStr, setCountriesStr] = useState('');
  const [rateUsd, setRateUsd] = useState(20);
  const [freeThresholdUsd, setFreeThresholdUsd] = useState(300);
  const [estimatedDaysEn, setEstimatedDaysEn] = useState('3–5 business days');
  const [codEnabled, setCodEnabled] = useState(false);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    await adminFetch('/api/admin/shipping', {
      method: 'POST',
      body: JSON.stringify({
        nameEn,
        nameAr,
        countries: countriesStr.split(',').map((s) => s.trim()).filter(Boolean),
        rateUsd: Number(rateUsd),
        freeThresholdUsd: Number(freeThresholdUsd),
        estimatedDaysEn,
        estimatedDaysAr: estimatedDaysEn,
        codEnabled,
        active: true,
      }),
    });
    setNameEn('');
    setNameAr('');
    setCountriesStr('');
    await onReload();
  };

  const toggleZone = async (z: ShippingZone, field: 'codEnabled' | 'active') => {
    await adminFetch(`/api/admin/shipping/${z.id}`, {
      method: 'PUT',
      body: JSON.stringify({ [field]: !z[field] }),
    });
    await onReload();
  };

  const updateRate = async (z: ShippingZone, newRate: number) => {
    await adminFetch(`/api/admin/shipping/${z.id}`, {
      method: 'PUT',
      body: JSON.stringify({ rateUsd: newRate }),
    });
    await onReload();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-[#171717]">
        Shipping Zones &amp; COD Rules
      </h1>

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-3 border border-[#E8E5E0] bg-white p-5 sm:grid-cols-3"
      >
        <input
          required
          value={nameEn}
          onChange={(e) => setNameEn(e.target.value)}
          placeholder="Zone Name (EN)"
          className="border border-[#E8E5E0] px-3 py-2 text-xs"
        />
        <input
          required
          dir="rtl"
          value={nameAr}
          onChange={(e) => setNameAr(e.target.value)}
          placeholder="اسم المنطقة (AR)"
          className="border border-[#E8E5E0] px-3 py-2 text-xs"
        />
        <input
          required
          value={countriesStr}
          onChange={(e) => setCountriesStr(e.target.value)}
          placeholder="Countries (comma separated)"
          className="border border-[#E8E5E0] px-3 py-2 text-xs"
        />
        <input
          type="number"
          value={rateUsd}
          onChange={(e) => setRateUsd(Number(e.target.value))}
          placeholder="Rate (USD)"
          className="border border-[#E8E5E0] px-3 py-2 text-xs"
        />
        <input
          type="number"
          value={freeThresholdUsd}
          onChange={(e) => setFreeThresholdUsd(Number(e.target.value))}
          placeholder="Free Shipping Over (USD)"
          className="border border-[#E8E5E0] px-3 py-2 text-xs"
        />
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={codEnabled}
              onChange={(e) => setCodEnabled(e.target.checked)}
            />
            <span>Allow COD</span>
          </label>
          <button
            type="submit"
            className="bg-[#171717] px-4 py-2 text-xs font-semibold text-white"
          >
            Add Zone
          </button>
        </div>
      </form>

      <div className="overflow-x-auto border border-[#E8E5E0] bg-white">
        <table className="w-full text-start text-xs">
          <thead>
            <tr className="border-b border-[#E8E5E0] bg-[#FAF9F6] text-[#777777]">
              <th className="p-3 text-start">Zone</th>
              <th className="p-3 text-start">Countries</th>
              <th className="p-3 text-start">Rate (USD)</th>
              <th className="p-3 text-start">Free Over</th>
              <th className="p-3 text-start">COD</th>
              <th className="p-3 text-start">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E5E0]">
            {zones.map((z) => (
              <tr key={z.id}>
                <td className="p-3 font-medium">
                  <p>{z.nameEn}</p>
                  <p className="text-[11px] text-[#777777]">{z.estimatedDaysEn}</p>
                </td>
                <td className="p-3 text-[#555555] max-w-xs">{z.countries.join(', ')}</td>
                <td className="p-3 tabular-nums">
                  <input
                    type="number"
                    defaultValue={z.rateUsd}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (val !== z.rateUsd) void updateRate(z, val);
                    }}
                    className="w-20 border border-[#E8E5E0] px-2 py-1 text-xs"
                  />
                </td>
                <td className="p-3 tabular-nums">${z.freeThresholdUsd.toFixed(2)}</td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => toggleZone(z, 'codEnabled')}
                    className={`underline ${z.codEnabled ? 'text-[#16A34A]' : 'text-[#777777]'}`}
                  >
                    {z.codEnabled ? 'COD Enabled' : 'Prepaid Only'}
                  </button>
                </td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => toggleZone(z, 'active')}
                    className="underline"
                  >
                    {z.active ? 'Active' : 'Disabled'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ==================== PAYMENTS VIEW ====================
export function AdminPaymentsView({
  orders,
  onReload,
}: {
  orders: Order[];
  onReload: () => Promise<void>;
}) {
  const { adminFetch } = useAuth();

  const updatePaymentStatus = async (orderId: string, paymentStatus: PaymentStatus) => {
    await adminFetch(`/api/admin/payments/${orderId}`, {
      method: 'PUT',
      body: JSON.stringify({ paymentStatus }),
    });
    await onReload();
  };

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold text-[#171717]">
        Payments &amp; Settlements (USD)
      </h1>
      <div className="overflow-x-auto border border-[#E8E5E0] bg-white">
        <table className="w-full text-start text-xs">
          <thead>
            <tr className="border-b border-[#E8E5E0] bg-[#FAF9F6] text-[#777777]">
              <th className="p-3 text-start">Order</th>
              <th className="p-3 text-start">Reference</th>
              <th className="p-3 text-start">Method</th>
              <th className="p-3 text-start">Mode</th>
              <th className="p-3 text-end">Amount (USD)</th>
              <th className="p-3 text-start">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E5E0]">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="p-3 font-mono font-medium">{o.orderNumber}</td>
                <td className="p-3 font-mono text-[#666666]">{o.paymentReference}</td>
                <td className="p-3 uppercase">{o.paymentMethod.replace('_', ' ')}</td>
                <td className="p-3 text-[#666666]">{o.paymentMode}</td>
                <td className="p-3 text-end font-semibold tabular-nums">
                  ${o.totalUsd.toFixed(2)}
                </td>
                <td className="p-3">
                  <select
                    value={o.paymentStatus}
                    onChange={(e) =>
                      updatePaymentStatus(o.id, e.target.value as PaymentStatus)
                    }
                    className="border border-[#E8E5E0] bg-white px-2 py-1 text-xs"
                  >
                    {PAYMENT_STATUSES.map((ps) => (
                      <option key={ps} value={ps}>{ps}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
