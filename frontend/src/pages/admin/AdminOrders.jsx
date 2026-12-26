import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Search, Trash2, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import { adminApi } from '../../services/api';
import {
  ORDER_STATUSES,
  formatCurrency,
  formatDateTime,
} from '../../utils/constants';
import { OrderStatusBadge } from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [fulfillmentType, setFulfillmentType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getOrders({
        search,
        status,
        fulfillmentType,
        startDate,
        sortBy,
        sortOrder,
        page,
        limit: 12,
      });
      setOrders(res.orders);
      setPagination(res.pagination);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [status, fulfillmentType, startDate, sortBy, sortOrder, page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadOrders();
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteOrder(deleteTarget.orderId);
      toast.success(`Order #${deleteTarget.orderId} deleted`);
      setDeleteTarget(null);
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete order');
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Order Management
        </h1>
        <p className="text-sm text-slate-600">
          Search, filter, pack, price, and update customer orders
        </p>
      </div>

      {/* Filters Bar */}
      <search>
        <form
          onSubmit={handleSearchSubmit}
          className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-6"
        >
          <div className="lg:col-span-2">
            <label htmlFor="order-search" className="sr-only">
              Search orders
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                id="order-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Order ID, Customer Name, Phone..."
                className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-green-600 focus:outline-none"
              />
            </div>
          </div>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-green-600 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by fulfillment"
            value={fulfillmentType}
            onChange={(e) => {
              setFulfillmentType(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-green-600 focus:outline-none"
          >
            <option value="">All Fulfillment</option>
            <option value="Store Pickup">Store Pickup</option>
            <option value="Home Delivery">Home Delivery</option>
          </select>

          <input
            type="date"
            aria-label="Filter from date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-green-600 focus:outline-none"
          />

          <div className="flex gap-2">
            <select
              aria-label="Sort orders"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [sb, so] = e.target.value.split(':');
                setSortBy(sb);
                setSortOrder(so);
              }}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm focus:border-green-600 focus:outline-none"
            >
              <option value="createdAt:desc">Newest First</option>
              <option value="createdAt:asc">Oldest First</option>
              <option value="totalAmount:desc">Amount: High-Low</option>
              <option value="totalAmount:asc">Amount: Low-High</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-green-600 px-4 py-2 text-sm font-bold text-white hover:bg-green-700"
            >
              Go
            </button>
          </div>
        </form>
      </search>

      {/* Orders Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-green-600 border-t-transparent" />
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No orders match your current filters.
          </div>
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Orders list">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Order Date</th>
                  <th className="px-4 py-3">Fulfillment</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-slate-900">
                      #{ord.orderId}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {ord.customerName}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {ord.customerPhone}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(ord.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                      {ord.fulfillmentType}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {ord.products?.length || 0}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {ord.subtotal > 0 || ord.deliveryCharge > 0
                        ? formatCurrency(ord.totalAmount)
                        : 'Pending'}
                    </td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge status={ord.orderStatus} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/admin/orders/${ord.orderId}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-green-50 px-2.5 py-1.5 text-xs font-bold text-green-700 hover:bg-green-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Open
                        </Link>
                        {['Cancelled', 'New Order'].includes(ord.orderStatus) && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ord)}
                            aria-label={`Delete order ${ord.orderId}`}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total}{' '}
              total orders)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant="danger"
        title={`Delete Order #${deleteTarget?.orderId}?`}
        message="This permanently removes the order and its notification logs from MongoDB. This action cannot be undone."
        confirmLabel="Delete Order"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
