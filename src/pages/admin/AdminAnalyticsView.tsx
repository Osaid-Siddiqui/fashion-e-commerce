import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import type {
  ChatConversation,
  Order,
  Product,
} from '../../types/ecommerce.ts';

export interface DashboardPayload {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalCustomers: number;
    newCustomers: number;
    returningCustomers: number;
    totalProducts: number;
    lowStockCount: number;
    outOfStockCount: number;
    avgOrderValue: number;
  };
  charts: {
    dailyRevenue: Array<{ date: string; revenue: number; orders: number }>;
    salesByCountry: Array<{ country: string; revenue: number; orders: number }>;
    salesByCategory: Array<{ category: string; revenue: number; units: number }>;
    orderStatusBreakdown: Array<{ status: string; count: number }>;
    paymentMethodBreakdown: Array<{ method: string; revenue: number; count: number }>;
    bestSellers: Array<{
      id: string;
      nameEn: string;
      nameAr: string;
      soldCount: number;
      revenue: number;
    }>;
  };
}

interface Props {
  dashboard: DashboardPayload;
  orders: Order[];
  products: Product[];
  chats: ChatConversation[];
  dateRange: string;
  onDateRangeChange: (range: string) => void;
  onNavigateTab: (tab: string) => void;
}

const CHART_COLORS = ['#171717', '#B69A75', '#6B665E', '#A8A298', '#D4C5AE'];

export function AdminAnalyticsView({
  dashboard,
  orders,
  products,
  chats,
  dateRange,
  onDateRangeChange,
  onNavigateTab,
}: Props) {
  const { pick } = useLanguage();
  const { kpis, charts } = dashboard;

  const kpiCards = [
    { label: 'Total Revenue (USD)', value: `$${kpis.totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}` },
    { label: 'Total Orders', value: String(kpis.totalOrders) },
    { label: 'Pending Orders', value: String(kpis.pendingOrders) },
    { label: 'Completed Orders', value: String(kpis.completedOrders) },
    { label: 'Average Order Value', value: `$${kpis.avgOrderValue.toFixed(2)}` },
    { label: 'Total Customers', value: String(kpis.totalCustomers) },
    { label: 'New / Returning', value: `${kpis.newCustomers} / ${kpis.returningCustomers}` },
    { label: 'Total Products', value: String(kpis.totalProducts) },
    { label: 'Low Stock Variants', value: String(kpis.lowStockCount) },
    { label: 'Out of Stock Variants', value: String(kpis.outOfStockCount) },
  ];

  const lowStockList = products.flatMap((p) =>
    p.variants
      .filter((v) => v.stock <= 5)
      .map((v) => ({ product: p, variant: v })),
  );

  const pendingShipments = orders.filter((o) =>
    ['Order Placed', 'Order Confirmed', 'Processing', 'Packed'].includes(o.orderStatus),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold text-[#171717]">
            Executive Overview
          </h1>
          <p className="text-xs text-[#777777]">
            Real-time USD revenue, order fulfillment, and global customer analytics
          </p>
        </div>

        <div className="flex items-center gap-1 bg-white border border-[#E8E5E0] p-1">
          {[
            { id: '7', label: '7 Days' },
            { id: '30', label: '30 Days' },
            { id: '90', label: '90 Days' },
            { id: 'all', label: 'All Time' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onDateRangeChange(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                dateRange === opt.id
                  ? 'bg-[#171717] text-white'
                  : 'text-[#666666] hover:text-[#171717]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 10 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="border border-[#E8E5E0] bg-white p-4"
          >
            <p className="text-[11px] font-medium text-[#777777] truncate">
              {card.label}
            </p>
            <p className="mt-1.5 text-xl font-semibold text-[#171717] tabular-nums">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Daily Revenue */}
        <div className="border border-[#E8E5E0] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#171717]">
            Revenue Over Time (USD)
          </h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.dailyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E5E0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#171717"
                  fill="#B69A75"
                  fillOpacity={0.25}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sales by Country */}
        <div className="border border-[#E8E5E0] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#171717]">
            Sales by Country (USD)
          </h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.salesByCountry}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E5E0" />
                <XAxis dataKey="country" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#171717" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sales by Category */}
        <div className="border border-[#E8E5E0] bg-white p-5">
          <h2 className="text-sm font-semibold text-[#171717]">
            Sales by Product Category (USD)
          </h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.salesByCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E5E0" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#B69A75" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Method & Order Status */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="border border-[#E8E5E0] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#171717]">
              Payment Methods
            </h2>
            <div className="mt-4 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.paymentMethodBreakdown}
                    dataKey="revenue"
                    nameKey="method"
                    cx="50%"
                    cy="50%"
                    outerRadius={68}
                    label
                  >
                    {charts.paymentMethodBreakdown.map((entry, idx) => (
                      <Cell
                        key={entry.method}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border border-[#E8E5E0] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#171717]">
              Order Status Breakdown
            </h2>
            <ul className="mt-4 space-y-2.5 text-xs">
              {charts.orderStatusBreakdown.map((item) => (
                <li
                  key={item.status}
                  className="flex items-center justify-between border-b border-[#E8E5E0] pb-2"
                >
                  <span className="text-[#444444]">{item.status}</span>
                  <span className="font-semibold tabular-nums text-[#171717]">
                    {item.count}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Operational Widgets */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Orders */}
        <div className="border border-[#E8E5E0] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#171717]">Recent Orders</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs text-[#B69A75] hover:underline"
            >
              View all
            </button>
          </div>
          <ul className="mt-4 divide-y divide-[#E8E5E0] text-xs">
            {orders.slice(0, 5).map((o) => (
              <li key={o.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-medium text-[#171717]">{o.orderNumber}</p>
                  <p className="text-[#777777]">{o.customerName} · {o.country}</p>
                </div>
                <div className="text-end tabular-nums">
                  <p className="font-semibold">${o.totalUsd.toFixed(2)}</p>
                  <p className="text-[11px] text-[#777777]">{o.orderStatus}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Best Selling Products & Low Stock */}
        <div className="border border-[#E8E5E0] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#171717]">Low Stock Alerts</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('inventory')}
              className="text-xs text-[#B69A75] hover:underline"
            >
              Manage Stock
            </button>
          </div>
          <ul className="mt-4 divide-y divide-[#E8E5E0] text-xs">
            {lowStockList.slice(0, 5).map(({ product, variant }) => (
              <li key={variant.id} className="flex items-center justify-between py-2.5">
                <div className="truncate pe-2">
                  <p className="font-medium text-[#171717] truncate">
                    {pick(product.nameEn, product.nameAr)}
                  </p>
                  <p className="font-mono text-[11px] text-[#777777]">
                    {variant.sku} ({variant.size})
                  </p>
                </div>
                <span
                  className={`font-semibold tabular-nums ${
                    variant.stock === 0 ? 'text-red-600' : 'text-amber-700'
                  }`}
                >
                  {variant.stock} left
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Pending Shipments & Recent Chats */}
        <div className="border border-[#E8E5E0] bg-white p-5 space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#171717]">Pending Shipments</h2>
              <span className="text-xs font-semibold tabular-nums text-[#171717]">
                {pendingShipments.length}
              </span>
            </div>
            <ul className="mt-3 divide-y divide-[#E8E5E0] text-xs">
              {pendingShipments.slice(0, 3).map((o) => (
                <li key={o.id} className="flex justify-between py-2">
                  <span>{o.orderNumber} ({o.city})</span>
                  <span className="text-[#777777]">{o.orderStatus}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[#E8E5E0] pt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#171717]">Recent Chat Threads</h2>
              <button
                type="button"
                onClick={() => onNavigateTab('chat')}
                className="text-xs text-[#B69A75] hover:underline"
              >
                Open Inbox
              </button>
            </div>
            <ul className="mt-3 divide-y divide-[#E8E5E0] text-xs">
              {chats.slice(0, 3).map((c) => (
                <li key={c.id} className="flex justify-between py-2">
                  <span className="font-medium text-[#171717]">{c.customerName}</span>
                  <span className="text-[#777777]">{c.status}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
