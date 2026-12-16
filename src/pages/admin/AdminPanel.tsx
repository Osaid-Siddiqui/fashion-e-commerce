import {
  BarChart3,
  Bell,
  Boxes,
  CreditCard,
  FileText,
  FolderTree,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShoppingCart,
  Star,
  Store,
  Tag,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useStorefront } from '../../context/StorefrontContext.tsx';
import type {
  ActivityLog,
  Category,
  ChatConversation,
  ChatMessage,
  Collection,
  Coupon,
  InventoryTransaction,
  NotificationItem,
  Order,
  Product,
  Review,
  ShippingZone,
  StoreSettings,
  WebsiteContent,
} from '../../types/ecommerce.ts';
import { AdminAnalyticsView, type DashboardPayload } from './AdminAnalyticsView.tsx';
import { AdminAuthGate } from './AdminAuthGate.tsx';
import {
  AdminCategoriesView,
  AdminCollectionsView,
  AdminProductsView,
} from './AdminCatalogViews.tsx';
import {
  AdminChatView,
  AdminContentView,
  AdminCouponsView,
  AdminNotificationsView,
  AdminReportsView,
  AdminReviewsView,
  AdminSettingsView,
} from './AdminEngagementViews.tsx';
import {
  AdminCustomersView,
  AdminInventoryView,
  AdminOrdersView,
  AdminPaymentsView,
  AdminShippingView,
} from './AdminOperationsViews.tsx';

interface AdminResponse extends DashboardPayload {
  envPasscodeConfigured?: boolean;
  data: {
    products: Product[];
    categories: Category[];
    collections: Collection[];
    orders: Order[];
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
    shippingZones: ShippingZone[];
    coupons: Coupon[];
    reviews: Review[];
    inventoryTransactions: InventoryTransaction[];
    websiteContent: WebsiteContent;
    chatConversations: ChatConversation[];
    chatMessages: ChatMessage[];
    notifications: NotificationItem[];
    activityLogs: ActivityLog[];
    settings: StoreSettings;
  };
}

export function AdminPanel() {
  const { section } = useParams();
  const navigate = useNavigate();
  const { adminToken, adminFetch, setAdminToken } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { refreshStorefront } = useStorefront();

  const activeTab = section || 'dashboard';
  const [dateRange, setDateRange] = useState('30');
  const [payload, setPayload] = useState<AdminResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    try {
      const res = await adminFetch(`/api/admin/dashboard?range=${dateRange}`);
      if (res.status === 401 || res.status === 403) {
        setAdminToken(null);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as AdminResponse;
        setPayload(json);
      }
    } finally {
      setLoading(false);
    }
  }, [adminToken, dateRange]);

  useEffect(() => {
    if (adminToken) {
      void loadDashboard();
    }
  }, [adminToken, loadDashboard]);

  const handleReload = async () => {
    await Promise.all([loadDashboard(), refreshStorefront()]);
  };

  if (!adminToken) {
    return <AdminAuthGate onSuccess={() => void loadDashboard()} />;
  }

  const unreadNotifs =
    payload?.data.notifications.filter((n) => !n.read).length || 0;

  const navItems = [
    { id: 'dashboard', label: t.admin.dashboard, icon: LayoutDashboard },
    { id: 'products', label: t.admin.products, icon: Package },
    { id: 'categories', label: t.admin.categories, icon: FolderTree },
    { id: 'collections', label: t.admin.collections, icon: Layers },
    { id: 'orders', label: t.admin.orders, icon: ShoppingCart },
    { id: 'customers', label: t.admin.customers, icon: Users },
    { id: 'inventory', label: t.admin.inventory, icon: Boxes },
    { id: 'shipping', label: t.admin.shipping, icon: Truck },
    { id: 'payments', label: t.admin.payments, icon: CreditCard },
    { id: 'coupons', label: t.admin.coupons, icon: Tag },
    { id: 'reviews', label: t.admin.reviews, icon: Star },
    { id: 'content', label: t.admin.content, icon: FileText },
    { id: 'chat', label: t.admin.chat, icon: MessageSquare },
    { id: 'notifications', label: t.admin.notifications, icon: Bell },
    { id: 'reports', label: t.admin.reports, icon: BarChart3 },
    { id: 'settings', label: t.admin.settings, icon: Settings },
  ];

  const goToTab = (id: string) => {
    setMobileOpen(false);
    navigate(id === 'dashboard' ? '/admin' : `/admin/${id}`);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#171717] text-[#E5E2DC]">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        {!collapsed && (
          <span className="font-editorial text-lg font-semibold tracking-wider text-white">
            {t.brandName}
          </span>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:flex h-8 w-8 items-center justify-center text-[#AAAAAA] hover:text-white"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-[#AAAAAA] hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => goToTab(item.id)}
              className={`flex w-full items-center gap-3 px-4 py-2.5 text-xs transition-colors ${
                active
                  ? 'bg-white/10 font-semibold text-white'
                  : 'text-[#B8B4AC] hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <Link
          to="/"
          className="flex items-center gap-2.5 px-2 py-2 text-xs text-[#B69A75] hover:text-white"
        >
          <Store className="h-4 w-4 shrink-0" />
          {!collapsed && <span>{t.admin.backToStore}</span>}
        </Link>
      </div>
    </div>
  );

  // Quick global search jump
  const handleGlobalSearch = (val: string) => {
    setGlobalSearch(val);
    const lower = val.trim().toLowerCase();
    if (!lower) return;
    if (lower.startsWith('mq-')) goToTab('orders');
  };

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] text-[#171717]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64">{sidebarContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E8E5E0] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden flex h-9 w-9 items-center justify-center border border-[#E8E5E0]"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="relative flex-1">
              <Search className="absolute top-2.5 start-3 h-3.5 w-3.5 text-[#777777]" />
              <input
                value={globalSearch}
                onChange={(e) => handleGlobalSearch(e.target.value)}
                placeholder="Search orders (MQ-...), products..."
                className="w-full border border-[#E8E5E0] bg-[#FAF9F6] py-1.5 ps-9 pe-3 text-xs focus:border-[#171717] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => goToTab('notifications')}
              className="relative flex h-9 w-9 items-center justify-center border border-[#E8E5E0] hover:border-[#171717]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -end-1 flex h-4 min-w-4 items-center justify-center bg-[#B69A75] px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadNotifs}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="border border-[#E8E5E0] px-3 py-1.5 text-xs font-medium hover:border-[#171717]"
            >
              {lang === 'en' ? 'العربية' : 'EN'}
            </button>

            <button
              type="button"
              onClick={() => setAdminToken(null)}
              className="inline-flex items-center gap-1.5 border border-[#E8E5E0] px-3 py-1.5 text-xs font-medium hover:border-[#171717]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.admin.logout}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {!payload || loading ? (
            <div className="space-y-4">
              <div className="h-24 animate-pulse bg-[#EAE6DE]" />
              <div className="h-64 animate-pulse bg-[#EAE6DE]" />
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <AdminAnalyticsView
                  dashboard={payload}
                  orders={payload.data.orders}
                  products={payload.data.products}
                  chats={payload.data.chatConversations}
                  dateRange={dateRange}
                  onDateRangeChange={setDateRange}
                  onNavigateTab={goToTab}
                />
              )}
              {activeTab === 'products' && (
                <AdminProductsView
                  products={payload.data.products}
                  categories={payload.data.categories}
                  collections={payload.data.collections}
                  onReload={handleReload}
                />
              )}
              {activeTab === 'categories' && (
                <AdminCategoriesView
                  categories={payload.data.categories}
                  onReload={handleReload}
                />
              )}
              {activeTab === 'collections' && (
                <AdminCollectionsView
                  collections={payload.data.collections}
                  onReload={handleReload}
                />
              )}
              {activeTab === 'orders' && (
                <AdminOrdersView
                  orders={payload.data.orders}
                  onReload={handleReload}
                />
              )}
              {activeTab === 'customers' && (
                <AdminCustomersView customers={payload.data.customers} />
              )}
              {activeTab === 'inventory' && (
                <AdminInventoryView
                  products={payload.data.products}
                  transactions={payload.data.inventoryTransactions}
                  onReload={handleReload}
                />
              )}
              {activeTab === 'shipping' && (
                <AdminShippingView
                  zones={payload.data.shippingZones}
                  onReload={handleReload}
                />
              )}
              {activeTab === 'payments' && (
                <AdminPaymentsView
                  orders={payload.data.orders}
                  onReload={handleReload}
                />
              )}
              {activeTab === 'coupons' && (
                <AdminCouponsView
                  coupons={payload.data.coupons}
                  onReload={handleReload}
                />
              )}
              {activeTab === 'reviews' && (
                <AdminReviewsView
                  reviews={payload.data.reviews}
                  products={payload.data.products}
                  onReload={handleReload}
                />
              )}
              {activeTab === 'content' && (
                <AdminContentView
                  content={payload.data.websiteContent}
                  onReload={handleReload}
                />
              )}
              {activeTab === 'chat' && (
                <AdminChatView
                  conversations={payload.data.chatConversations}
                  messages={payload.data.chatMessages}
                  onReload={handleReload}
                />
              )}
              {activeTab === 'notifications' && (
                <AdminNotificationsView
                  notifications={payload.data.notifications}
                  onReload={handleReload}
                />
              )}
              {activeTab === 'reports' && (
                <AdminReportsView
                  orders={payload.data.orders}
                  products={payload.data.products}
                  dashboard={payload}
                />
              )}
              {activeTab === 'settings' && (
                <AdminSettingsView
                  settings={payload.data.settings}
                  logs={payload.data.activityLogs}
                  envPasscodeConfigured={payload.envPasscodeConfigured}
                  onReload={handleReload}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
