import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { RefreshCw } from 'lucide-react';
import { adminApi } from '../../services/api';
import { formatDateTime } from '../../utils/constants';

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getNotifications({
        status: statusFilter,
        limit: 50,
      });
      setNotifications(res.notifications || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [statusFilter]);

  const handleRetry = async (orderId, notificationId) => {
    try {
      await adminApi.retryNotification(orderId, notificationId);
      toast.success('Retry attempt completed');
      loadNotifications();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Retry failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            WhatsApp Notification Logs
          </h1>
          <p className="text-sm text-slate-600">
            Audit trail of shopkeeper and customer WhatsApp alerts
          </p>
        </div>

        <select
          aria-label="Filter notification status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="sent">Sent</option>
          <option value="failed">Failed</option>
          <option value="pending">Pending</option>
          <option value="unavailable">Unavailable</option>
        </select>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-green-600 border-t-transparent" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No notification records found.
          </div>
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Notification logs">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Details / Error</th>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {notifications.map((n) => (
                  <tr key={n._id}>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      #{n.orderId}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">
                      {n.notificationType.replace(/_/g, ' ')}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{n.recipient}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                          n.status === 'sent'
                            ? 'bg-green-100 text-green-800'
                            : n.status === 'failed'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {n.status}
                      </span>
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-xs text-slate-500">
                      {n.errorMessage || n.providerMessageId || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(n.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {n.status !== 'sent' && (
                        <button
                          type="button"
                          onClick={() => handleRetry(n.orderId, n._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Retry
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
