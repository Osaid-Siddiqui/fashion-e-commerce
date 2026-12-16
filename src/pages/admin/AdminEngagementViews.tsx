import { Download, KeyRound, Send } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext.tsx';
import type {
  ActivityLog,
  ChatConversation,
  ChatMessage,
  Coupon,
  NotificationItem,
  Order,
  Product,
  Review,
  StoreSettings,
  WebsiteContent,
} from '../../types/ecommerce.ts';
import type { DashboardPayload } from './AdminAnalyticsView.tsx';

// ==================== COUPONS VIEW ====================
export function AdminCouponsView({
  coupons,
  onReload,
}: {
  coupons: Coupon[];
  onReload: () => Promise<void>;
}) {
  const { adminFetch } = useAuth();
  const [code, setCode] = useState('');
  const [type, setType] = useState<'percentage' | 'fixed'>('percentage');
  const [value, setValue] = useState(15);
  const [minOrderUsd, setMinOrderUsd] = useState(100);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    await adminFetch('/api/admin/coupons', {
      method: 'POST',
      body: JSON.stringify({ code, type, value, minOrderUsd, maxUses: 500 }),
    });
    setCode('');
    await onReload();
  };

  const toggleActive = async (c: Coupon) => {
    await adminFetch(`/api/admin/coupons/${c.id}`, {
      method: 'PUT',
      body: JSON.stringify({ active: !c.active }),
    });
    await onReload();
  };

  const handleDelete = async (id: string) => {
    await adminFetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    await onReload();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-[#171717]">
        Coupons &amp; Discounts
      </h1>

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 gap-3 border border-[#E8E5E0] bg-white p-5 sm:grid-cols-5 sm:items-end"
      >
        <div>
          <label className="block text-xs font-medium mb-1">Code</label>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="EID20"
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'percentage' | 'fixed')}
            className="w-full border border-[#E8E5E0] bg-white px-3 py-2 text-xs"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed (USD)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Value</label>
          <input
            type="number"
            required
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Min Order (USD)</label>
          <input
            type="number"
            value={minOrderUsd}
            onChange={(e) => setMinOrderUsd(Number(e.target.value))}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          className="bg-[#171717] px-4 py-2 text-xs font-semibold text-white"
        >
          Create Coupon
        </button>
      </form>

      <div className="overflow-x-auto border border-[#E8E5E0] bg-white">
        <table className="w-full text-start text-xs">
          <thead>
            <tr className="border-b border-[#E8E5E0] bg-[#FAF9F6] text-[#777777]">
              <th className="p-3 text-start">Code</th>
              <th className="p-3 text-start">Discount</th>
              <th className="p-3 text-start">Min Order</th>
              <th className="p-3 text-start">Usage</th>
              <th className="p-3 text-start">Status</th>
              <th className="p-3 text-end">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E5E0]">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-mono font-semibold">{c.code}</td>
                <td className="p-3 tabular-nums">
                  {c.type === 'percentage' ? `${c.value}%` : `$${c.value.toFixed(2)}`}
                </td>
                <td className="p-3 tabular-nums">${c.minOrderUsd.toFixed(2)}</td>
                <td className="p-3 tabular-nums">{c.usedCount} / {c.maxUses}</td>
                <td className="p-3">
                  <button
                    type="button"
                    onClick={() => toggleActive(c)}
                    className={`underline ${c.active ? 'text-[#16A34A]' : 'text-[#777777]'}`}
                  >
                    {c.active ? 'Active' : 'Paused'}
                  </button>
                </td>
                <td className="p-3 text-end">
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="text-red-600 hover:underline"
                  >
                    Delete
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

// ==================== REVIEWS VIEW ====================
export function AdminReviewsView({
  reviews,
  products,
  onReload,
}: {
  reviews: Review[];
  products: Product[];
  onReload: () => Promise<void>;
}) {
  const { adminFetch } = useAuth();

  const toggleApprove = async (r: Review) => {
    await adminFetch(`/api/admin/reviews/${r.id}`, {
      method: 'PUT',
      body: JSON.stringify({ approved: !r.approved }),
    });
    await onReload();
  };

  const handleDelete = async (id: string) => {
    await adminFetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
    await onReload();
  };

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold text-[#171717]">
        Client Reviews ({reviews.length})
      </h1>
      <div className="space-y-3">
        {reviews.map((r) => {
          const prod = products.find((p) => p.id === r.productId);
          return (
            <div
              key={r.id}
              className="flex flex-col justify-between gap-4 border border-[#E8E5E0] bg-white p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-[#171717]">
                  {r.title} · {r.rating}/5 ★
                </p>
                <p className="text-[#555555]">{r.comment}</p>
                <p className="text-[#777777]">
                  {r.customerName} ({r.customerEmail}) on {prod?.nameEn || r.productId}
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs shrink-0">
                <button
                  type="button"
                  onClick={() => toggleApprove(r)}
                  className="border border-[#E8E5E0] px-3 py-1.5"
                >
                  {r.approved ? 'Hide' : 'Approve'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(r.id)}
                  className="text-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==================== WEBSITE CONTENT VIEW (BILINGUAL CMS) ====================
export function AdminContentView({
  content,
  onReload,
}: {
  content: WebsiteContent;
  onReload: () => Promise<void>;
}) {
  const { adminFetch } = useAuth();
  const [form, setForm] = useState<WebsiteContent>(content);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm(content);
  }, [content]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    await adminFetch('/api/admin/content', {
      method: 'PUT',
      body: JSON.stringify(form),
    });
    setSaved(true);
    await onReload();
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-[#171717]">
          Bilingual Website Content (EN / AR)
        </h1>
        <button
          type="submit"
          className="bg-[#171717] px-6 py-2 text-xs font-semibold text-white"
        >
          Publish Content Changes
        </button>
      </div>

      {saved && (
        <p className="text-xs font-medium text-[#16A34A]">
          Storefront content updated live across English and Arabic views.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 border border-[#E8E5E0] bg-white p-6 md:grid-cols-2">
        <div>
          <label className="block text-xs font-medium mb-1">Hero Headline (English)</label>
          <input
            value={form.heroTitleEn}
            onChange={(e) => setForm({ ...form, heroTitleEn: e.target.value })}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Hero Headline (Arabic)</label>
          <input
            dir="rtl"
            value={form.heroTitleAr}
            onChange={(e) => setForm({ ...form, heroTitleAr: e.target.value })}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Hero Subtitle (English)</label>
          <textarea
            rows={2}
            value={form.heroSubtitleEn}
            onChange={(e) => setForm({ ...form, heroSubtitleEn: e.target.value })}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Hero Subtitle (Arabic)</label>
          <textarea
            rows={2}
            dir="rtl"
            value={form.heroSubtitleAr}
            onChange={(e) => setForm({ ...form, heroSubtitleAr: e.target.value })}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs font-medium mb-1">Hero Campaign Image URL</label>
          <input
            value={form.heroImage}
            onChange={(e) => setForm({ ...form, heroImage: e.target.value })}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Promo Banner (English)</label>
          <input
            value={form.promoBannerEn}
            onChange={(e) => setForm({ ...form, promoBannerEn: e.target.value })}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Promo Banner (Arabic)</label>
          <input
            dir="rtl"
            value={form.promoBannerAr}
            onChange={(e) => setForm({ ...form, promoBannerAr: e.target.value })}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <div className="md:col-span-2">
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={form.promoActive}
              onChange={(e) => setForm({ ...form, promoActive: e.target.checked })}
            />
            <span>Show Top Promotional Banner</span>
          </label>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Footer About (English)</label>
          <textarea
            rows={2}
            value={form.footerAboutEn}
            onChange={(e) => setForm({ ...form, footerAboutEn: e.target.value })}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Footer About (Arabic)</label>
          <textarea
            rows={2}
            dir="rtl"
            value={form.footerAboutAr}
            onChange={(e) => setForm({ ...form, footerAboutAr: e.target.value })}
            className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
          />
        </div>
      </div>
    </form>
  );
}

// ==================== LIVE CHAT INBOX ====================
export function AdminChatView({
  conversations,
  messages,
  onReload,
}: {
  conversations: ChatConversation[];
  messages: ChatMessage[];
  onReload: () => Promise<void>;
}) {
  const { adminFetch } = useAuth();
  const [activeId, setActiveId] = useState(conversations[0]?.id || '');
  const [reply, setReply] = useState('');

  const activeMessages = messages.filter((m) => m.conversationId === activeId);

  const handleReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeId || !reply.trim()) return;
    await adminFetch(`/api/admin/chat/${activeId}/reply`, {
      method: 'POST',
      body: JSON.stringify({ text: reply.trim() }),
    });
    setReply('');
    await onReload();
  };

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold text-[#171717]">
        Live Client Concierge Chat
      </h1>
      <div className="grid h-[500px] grid-cols-1 border border-[#E8E5E0] bg-white md:grid-cols-12">
        <div className="border-e border-[#E8E5E0] overflow-y-auto md:col-span-4">
          {conversations.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveId(c.id)}
              className={`block w-full border-b border-[#E8E5E0] p-4 text-start text-xs ${
                activeId === c.id ? 'bg-[#FAF9F6]' : 'hover:bg-[#FAF9F6]'
              }`}
            >
              <div className="flex justify-between font-semibold text-[#171717]">
                <span>{c.customerName}</span>
                {c.unreadAdmin > 0 && (
                  <span className="text-[#B69A75] tabular-nums">({c.unreadAdmin})</span>
                )}
              </div>
              <p className="mt-1 text-[#777777]">{c.customerEmail}</p>
            </button>
          ))}
        </div>

        <div className="flex flex-col md:col-span-8">
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {activeMessages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.sender === 'admin' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[75%] px-3.5 py-2.5 text-xs ${
                    m.sender === 'admin'
                      ? 'bg-[#171717] text-white'
                      : 'border border-[#E8E5E0] bg-[#FAF9F6] text-[#171717]'
                  }`}
                >
                  {m.text}
                </div>
                <span className="mt-1 text-[10px] text-[#777777]">
                  {m.senderName} · {m.createdAt.slice(11, 16)}
                </span>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleReply}
            className="flex gap-2 border-t border-[#E8E5E0] p-3"
          >
            <input
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Write a concierge reply..."
              className="flex-1 border border-[#E8E5E0] px-3 py-2 text-xs focus:border-[#171717] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 bg-[#171717] px-4 py-2 text-xs font-medium text-white"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Reply</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// ==================== NOTIFICATIONS VIEW ====================
export function AdminNotificationsView({
  notifications,
  onReload,
}: {
  notifications: NotificationItem[];
  onReload: () => Promise<void>;
}) {
  const { adminFetch } = useAuth();

  const markAllRead = async () => {
    await adminFetch('/api/admin/notifications/read', {
      method: 'PUT',
      body: JSON.stringify({}),
    });
    await onReload();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-[#171717]">Notifications</h1>
        <button
          type="button"
          onClick={markAllRead}
          className="border border-[#171717] px-4 py-2 text-xs font-medium"
        >
          Mark All Read
        </button>
      </div>
      <div className="divide-y divide-[#E8E5E0] border border-[#E8E5E0] bg-white">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`flex items-start justify-between gap-4 p-4 text-xs ${
              n.read ? 'opacity-65' : 'bg-[#FAF9F6]'
            }`}
          >
            <div>
              <p className="font-semibold text-[#171717]">{n.titleEn}</p>
              <p className="mt-1 text-[#555555]">{n.messageEn}</p>
            </div>
            <span className="text-[#777777] tabular-nums shrink-0">
              {n.createdAt.slice(0, 10)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==================== REPORTS & EXPORTS VIEW ====================
export function AdminReportsView({
  orders,
  products,
  dashboard,
}: {
  orders: Order[];
  products: Product[];
  dashboard: DashboardPayload;
}) {
  const downloadCsv = (filename: string, rows: string[][]) => {
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportOrders = () => {
    downloadCsv('maison-qamar-orders.csv', [
      ['OrderNumber', 'Date', 'Customer', 'Country', 'PaymentMethod', 'PaymentStatus', 'OrderStatus', 'TotalUSD'],
      ...orders.map((o) => [
        o.orderNumber,
        o.createdAt,
        o.customerName,
        o.country,
        o.paymentMethod,
        o.paymentStatus,
        o.orderStatus,
        o.totalUsd.toFixed(2),
      ]),
    ]);
  };

  const exportInventory = () => {
    downloadCsv('maison-qamar-inventory.csv', [
      ['SKU', 'Product', 'Size', 'Color', 'AvailableStock', 'PriceUSD'],
      ...products.flatMap((p) =>
        p.variants.map((v) => [
          v.sku,
          p.nameEn,
          v.size,
          v.color,
          String(v.stock),
          String(p.salePriceUsd ?? p.priceUsd),
        ]),
      ),
    ]);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-[#171717]">
        Reports &amp; Exports
      </h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="border border-[#E8E5E0] bg-white p-6 space-y-3">
          <h2 className="text-sm font-semibold">Orders &amp; Revenue Report (CSV)</h2>
          <p className="text-xs text-[#666666]">
            Export all {orders.length} international and Pakistan orders with USD totals and payment statuses.
          </p>
          <button
            type="button"
            onClick={exportOrders}
            className="inline-flex items-center gap-2 bg-[#171717] px-4 py-2 text-xs font-medium text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Orders CSV</span>
          </button>
        </div>

        <div className="border border-[#E8E5E0] bg-white p-6 space-y-3">
          <h2 className="text-sm font-semibold">Variant Inventory Valuation (CSV)</h2>
          <p className="text-xs text-[#666666]">
            Export per-SKU stock counts and USD retail pricing across all products.
          </p>
          <button
            type="button"
            onClick={exportInventory}
            className="inline-flex items-center gap-2 bg-[#171717] px-4 py-2 text-xs font-medium text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Inventory CSV</span>
          </button>
        </div>
      </div>

      <div className="border border-[#E8E5E0] bg-white p-6">
        <h2 className="text-sm font-semibold mb-3">Best-Selling Products</h2>
        <table className="w-full text-start text-xs">
          <thead>
            <tr className="border-b border-[#E8E5E0] text-[#777777]">
              <th className="py-2 text-start">Product</th>
              <th className="py-2 text-end">Units Sold</th>
              <th className="py-2 text-end">Est. Revenue (USD)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E5E0]">
            {dashboard.charts.bestSellers.map((b) => (
              <tr key={b.id}>
                <td className="py-2.5 font-medium">{b.nameEn}</td>
                <td className="py-2.5 text-end tabular-nums">{b.soldCount}</td>
                <td className="py-2.5 text-end font-semibold tabular-nums">
                  ${b.revenue.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ==================== SETTINGS & ACTIVITY LOGS VIEW ====================
export function AdminSettingsView({
  settings,
  logs,
  envPasscodeConfigured,
  onReload,
}: {
  settings: StoreSettings;
  logs: ActivityLog[];
  envPasscodeConfigured?: boolean;
  onReload: () => Promise<void>;
}) {
  const { adminFetch } = useAuth();
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saved, setSaved] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    await adminFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(form),
    });
    setSaved(true);
    await onReload();
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);
    if (newPassword.length < 4) {
      setPasswordStatus({ type: 'error', message: 'Passcode must be at least 4 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: 'error', message: 'New passcodes do not match.' });
      return;
    }
    setUpdatingPassword(true);
    try {
      const res = await adminFetch('/api/admin/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPasswordStatus({
          type: 'error',
          message: json.error || 'Unable to update passcode.',
        });
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStatus({
        type: 'success',
        message: 'Administrator passcode updated live.',
      });
      await onReload();
    } catch {
      setPasswordStatus({
        type: 'error',
        message: 'Unable to reach server to update passcode.',
      });
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-[#171717]">
        Store Settings, Security &amp; Activity Logs
      </h1>

      <form
        onSubmit={handleSave}
        className="space-y-4 border border-[#E8E5E0] bg-white p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium mb-1">Store Name (EN)</label>
            <input
              value={form.storeNameEn}
              onChange={(e) => setForm({ ...form, storeNameEn: e.target.value })}
              className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Store Name (AR)</label>
            <input
              dir="rtl"
              value={form.storeNameAr}
              onChange={(e) => setForm({ ...form, storeNameAr: e.target.value })}
              className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Low Stock Threshold</label>
            <input
              type="number"
              value={form.lowStockThreshold}
              onChange={(e) =>
                setForm({ ...form, lowStockThreshold: Number(e.target.value) })
              }
              className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium mb-1">Customs &amp; Import Note (EN)</label>
            <textarea
              rows={2}
              value={form.customsNoteEn}
              onChange={(e) => setForm({ ...form, customsNoteEn: e.target.value })}
              className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Customs &amp; Import Note (AR)</label>
            <textarea
              rows={2}
              dir="rtl"
              value={form.customsNoteAr}
              onChange={(e) => setForm({ ...form, customsNoteAr: e.target.value })}
              className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.codGlobalEnabled}
              onChange={(e) =>
                setForm({ ...form, codGlobalEnabled: e.target.checked })
              }
            />
            <span>Enable Cash on Delivery (COD) for Eligible Zones</span>
          </label>
          <span className="text-[#777777]">
            Active Payment Mode: <strong>{form.paymentGatewayMode.toUpperCase()}</strong>
          </span>
        </div>

        {saved && <p className="text-xs text-[#16A34A]">Settings saved.</p>}

        <button
          type="submit"
          className="bg-[#171717] px-6 py-2.5 text-xs font-semibold text-white"
        >
          Save Settings
        </button>
      </form>

      {/* Administrator Password Management */}
      <form
        onSubmit={handlePasswordChange}
        className="space-y-4 border border-[#E8E5E0] bg-white p-6"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#B69A75]" />
          <h2 className="text-sm font-semibold text-[#171717]">
            Administrator Password
          </h2>
        </div>

        {envPasscodeConfigured ? (
          <p className="text-xs leading-relaxed text-[#666666]">
            Your admin passcode is currently managed by the{' '}
            <code className="bg-[#FAF9F6] px-1 py-0.5 text-[#171717]">ADMIN_PASSCODE</code>{' '}
            environment variable. To change it from this dashboard instead, leave{' '}
            <code className="bg-[#FAF9F6] px-1 py-0.5 text-[#171717]">ADMIN_PASSCODE</code>{' '}
            unset in Vercel and redeploy.
          </p>
        ) : (
          <>
            <p className="text-xs text-[#666666]">
              Update the administrator passcode used to access this dashboard (minimum 4 characters).
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-w-xl">
              <div>
                <label className="block text-xs font-medium mb-1">New Passcode</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 4 characters"
                  className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Confirm Passcode</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new passcode"
                  className="w-full border border-[#E8E5E0] px-3 py-2 text-xs"
                />
              </div>
            </div>

            {passwordStatus && (
              <p
                className={`text-xs font-medium ${
                  passwordStatus.type === 'success' ? 'text-[#16A34A]' : 'text-red-600'
                }`}
              >
                {passwordStatus.message}
              </p>
            )}

            <button
              type="submit"
              disabled={updatingPassword}
              className="bg-[#171717] px-5 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {updatingPassword ? 'Updating...' : 'Update Admin Passcode'}
            </button>
          </>
        )}
      </form>

      <div className="border border-[#E8E5E0] bg-white p-6">
        <h2 className="text-sm font-semibold mb-3">Recent Activity Logs</h2>
        <ul className="divide-y divide-[#E8E5E0] text-xs">
          {logs.slice(0, 15).map((log) => (
            <li key={log.id} className="flex items-center justify-between py-2.5">
              <div>
                <span className="font-semibold text-[#171717]">{log.action}</span>
                <span className="ms-2 text-[#555555]">{log.details}</span>
              </div>
              <span className="text-[#777777] tabular-nums">
                {log.createdAt.slice(0, 16).replace('T', ' ')}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
