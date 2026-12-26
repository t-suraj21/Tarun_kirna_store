import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  BellRing,
  Clock,
  Package,
  PackageCheck,
  CheckCircle2,
  XCircle,
  CalendarDays,
  ArrowRight,
  IndianRupee,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { formatCurrency, formatDateTime } from '../../utils/constants';
import { OrderStatusBadge } from '../../components/StatusBadge';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .getDashboard()
      .then((res) => setData(res))
      .catch((err) =>
        setError(err.response?.data?.message || 'Failed to load dashboard')
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-green-600 border-t-transparent" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error || 'Unable to load dashboard data.'}
      </div>
    );
  }

  const { stats, statusBreakdown, dailyTrend, recentOrders, recentNotifications } =
    data;

  const cards = [
    { label: 'Total Orders', value: stats.totalOrders, icon: ShoppingBag, color: 'bg-slate-100 text-slate-700' },
    { label: 'New Orders', value: stats.newOrders, icon: BellRing, color: 'bg-blue-50 text-blue-700' },
    { label: 'Pending Orders', value: stats.pendingOrders, icon: Clock, color: 'bg-indigo-50 text-indigo-700' },
    { label: 'Being Packed', value: stats.packingOrders, icon: Package, color: 'bg-amber-50 text-amber-700' },
    { label: 'Packed / Ready', value: stats.packedOrders, icon: PackageCheck, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Completed', value: stats.completedOrders, icon: CheckCircle2, color: 'bg-green-100 text-green-800' },
    { label: 'Cancelled', value: stats.cancelledOrders, icon: XCircle, color: 'bg-red-50 text-red-700' },
    { label: "Today's Orders", value: stats.todaysOrders, icon: CalendarDays, color: 'bg-teal-50 text-teal-700' },
  ];

  const maxDailyCount = Math.max(1, ...(dailyTrend || []).map((d) => d.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Dashboard Overview
          </h1>
          <p className="text-sm text-slate-600">
            Real-time store activity, packing queue, and order metrics
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-green-200 bg-white px-4 py-2.5 shadow-xs">
          <IndianRupee className="h-4 w-4 text-green-600" />
          <span className="text-xs font-semibold text-slate-500">
            Total Billed Revenue:
          </span>
          <span className="text-base font-extrabold text-green-700">
            {formatCurrency(stats.totalRevenue)}
          </span>
        </div>
      </div>

      {/* 8 Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </p>
                <p className="font-display mt-1.5 text-2xl font-extrabold text-slate-900">
                  {card.value}
                </p>
              </div>
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.color}`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts / Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Status Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Order Status Breakdown
          </h2>
          <div className="mt-4 space-y-3">
            {statusBreakdown.map((item) => {
              const pct =
                stats.totalOrders > 0
                  ? Math.round((item.count / stats.totalOrders) * 100)
                  : 0;
              return (
                <div key={item.status}>
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>{item.status}</span>
                    <span>
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-green-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 7-Day Activity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Last 7 Days Order Volume
          </h2>
          {dailyTrend.length === 0 ? (
            <p className="mt-8 text-center text-sm text-slate-500">
              No orders placed in the last 7 days yet.
            </p>
          ) : (
            <div className="mt-6 flex h-48 items-end gap-3">
              {dailyTrend.map((day) => {
                const heightPct = Math.max(
                  10,
                  Math.round((day.count / maxDailyCount) * 100)
                );
                return (
                  <div
                    key={day._id}
                    className="flex flex-1 flex-col items-center gap-1.5"
                  >
                    <span className="text-xs font-bold text-slate-700">
                      {day.count}
                    </span>
                    <div className="flex h-32 w-full items-end rounded-lg bg-slate-50 p-1">
                      <div
                        className="w-full rounded-md bg-green-600"
                        style={{ height: `${heightPct}%` }}
                        title={`${day._id}: ${day.count} orders`}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500">
                      {day._id.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders & Recent Notifications */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-bold text-green-700 hover:underline"
            >
              View All Orders
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No orders received yet.
            </p>
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Recent orders">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5 pr-3">Order ID</th>
                    <th className="py-2.5 pr-3">Customer</th>
                    <th className="py-2.5 pr-3">Fulfillment</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((ord) => (
                    <tr key={ord._id}>
                      <td className="py-3 pr-3 font-bold text-slate-900">
                        #{ord.orderId}
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-medium text-slate-800">
                          {ord.customerName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {ord.customerPhone}
                        </p>
                      </td>
                      <td className="py-3 pr-3 text-xs font-medium text-slate-600">
                        {ord.fulfillmentType}
                      </td>
                      <td className="py-3 pr-3">
                        <OrderStatusBadge status={ord.orderStatus} />
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          to={`/admin/orders/${ord.orderId}`}
                          className="rounded-lg bg-green-50 px-3 py-1.5 text-xs font-bold text-green-700 hover:bg-green-100"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Recent Activity
            </h2>
            <Link
              to="/admin/notifications"
              className="text-xs font-bold text-green-700 hover:underline"
            >
              All Logs
            </Link>
          </div>
          {recentNotifications.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No WhatsApp notifications logged yet.
            </p>
          ) : (
            <ul className="space-y-3 text-xs">
              {recentNotifications.map((n) => (
                <li
                  key={n._id}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-slate-900">#{n.orderId}</span>
                    <span
                      className={`uppercase ${
                        n.status === 'sent'
                          ? 'text-green-700'
                          : n.status === 'failed'
                          ? 'text-red-600'
                          : 'text-amber-700'
                      }`}
                    >
                      {n.status}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600">
                    {n.notificationType.replace(/_/g, ' ')} → {n.recipient}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {formatDateTime(n.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
