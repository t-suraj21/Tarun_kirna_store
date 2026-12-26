import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  PackageCheck,
  Save,
  RefreshCw,
  CheckCircle2,
  XCircle,
  IndianRupee,
  Bell,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { formatCurrency, formatDateTime } from '../../utils/constants';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function AdminOrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const [products, setProducts] = useState([]);
  const [internalNotes, setInternalNotes] = useState('');
  const [deliveryCharge, setDeliveryCharge] = useState(0);
  const [paymentStatus, setPaymentStatus] = useState('Pending');
  const [transactionId, setTransactionId] = useState('');

  const [savingProducts, setSavingProducts] = useState(false);
  const [savingPricing, setSavingPricing] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [confirmPackOpen, setConfirmPackOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelBox, setShowCancelBox] = useState(false);

  const fetchOrder = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getOrderById(id);
      setOrder(res.order);
      setNotifications(res.notifications || []);
      setProducts(
        res.order.products.map((p) => ({
          ...p,
          availableQuantity:
            p.availableQuantity !== null && p.availableQuantity !== undefined
              ? p.availableQuantity
              : p.requestedQuantity,
          actualPrice: p.actualPrice || 0,
          substitutionDetails: p.substitutionDetails || {
            substitutedWith: '',
            approvedByCustomer: false,
            notes: '',
          },
        }))
      );
      setInternalNotes(res.order.internalNotes || '');
      setDeliveryCharge(res.order.deliveryCharge || 0);
      setPaymentStatus(res.order.paymentStatus || 'Pending');
      setTransactionId(res.order.transactionId || '');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load order');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handleProductChange = (idx, field, value) => {
    setProducts((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = { ...item, [field]: value };
        if (field === 'availabilityStatus' && value === 'Unavailable') {
          updated.availableQuantity = 0;
        }
        return updated;
      })
    );
  };

  const handleSubstitutionChange = (idx, field, value) => {
    setProducts((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              substitutionDetails: {
                ...item.substitutionDetails,
                [field]: value,
              },
            }
          : item
      )
    );
  };

  // Live calculations
  const computedProductTotal = products.reduce((sum, item) => {
    if (item.availabilityStatus === 'Unavailable') return sum;
    const qty = Number(item.availableQuantity || 0);
    const price = Number(item.actualPrice || 0);
    return sum + Math.round(qty * price * 100) / 100;
  }, 0);

  const effectiveDelivery =
    order?.fulfillmentType === 'Store Pickup' ? 0 : Number(deliveryCharge || 0);
  const computedFinalTotal =
    Math.round((computedProductTotal + effectiveDelivery) * 100) / 100;

  const handleSaveProducts = async () => {
    setSavingProducts(true);
    try {
      const payload = {
        products: products.map((p) => ({
          _id: p._id,
          productName: p.productName,
          requestedQuantity: Number(p.requestedQuantity),
          requestedUnit: p.requestedUnit,
          availableQuantity:
            p.availabilityStatus === 'Unavailable'
              ? 0
              : Number(p.availableQuantity || 0),
          actualPrice: Number(p.actualPrice || 0),
          availabilityStatus: p.availabilityStatus,
          substitutionDetails: p.substitutionDetails,
        })),
        internalNotes,
      };

      const res = await adminApi.updateOrderProducts(order.orderId, payload);
      setOrder(res.order);
      toast.success('Products and bill totals saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save products');
    } finally {
      setSavingProducts(false);
    }
  };

  const handleSavePricing = async (overridePaymentStatus = null) => {
    setSavingPricing(true);
    try {
      const res = await adminApi.updateOrderPricing(order.orderId, {
        deliveryCharge: effectiveDelivery,
        paymentStatus: overridePaymentStatus || paymentStatus,
        transactionId,
        internalNotes,
      });
      setOrder(res.order);
      if (overridePaymentStatus) setPaymentStatus(overridePaymentStatus);
      toast.success('Pricing & payment details updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update pricing');
    } finally {
      setSavingPricing(false);
    }
  };

  const handleStatusChange = async (newStatus, reason = '') => {
    if (updatingStatus) return;
    setUpdatingStatus(true);
    try {
      const res = await adminApi.updateOrderStatus(order.orderId, {
        orderStatus: newStatus,
        cancellationReason: reason,
      });
      setOrder(res.order);
      setShowCancelBox(false);
      toast.success(`Order status updated to ${newStatus}`);

      if (res.notification) {
        if (res.notification.status === 'sent') {
          toast.success('WhatsApp notification sent to customer!');
        } else {
          toast(
            `WhatsApp status: ${res.notification.status} (${res.notification.errorMessage || 'Check notification logs'})`,
            { icon: 'ℹ️' }
          );
        }
      }
      fetchOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleRetryNotification = async (notificationId) => {
    try {
      await adminApi.retryNotification(order.orderId, notificationId);
      toast.success('Notification retry processed');
      fetchOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Retry failed');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-green-600 border-t-transparent" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Order not found.
      </div>
    );
  }

  const isAlreadyPacked = Boolean(order.packedAt) || order.orderStatus === 'Packed';

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/orders"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-display text-2xl font-extrabold text-slate-900">
                Order #{order.orderId}
              </h1>
              <OrderStatusBadge status={order.orderStatus} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
            <p className="text-xs text-slate-500">
              Placed on {formatDateTime(order.createdAt)} • {order.fulfillmentType}
            </p>
          </div>
        </div>

        {/* Status Action Buttons */}
        <div className="flex flex-wrap gap-2">
          {order.orderStatus === 'New Order' && (
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => handleStatusChange('Accepted')}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Accept Order
            </button>
          )}
          {['New Order', 'Accepted'].includes(order.orderStatus) && (
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => handleStatusChange('Packing')}
              className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50"
            >
              Start Packing
            </button>
          )}
          {!['Packed', 'Ready for Pickup', 'Out for Delivery', 'Completed', 'Cancelled'].includes(
            order.orderStatus
          ) && (
            <button
              type="button"
              disabled={updatingStatus || isAlreadyPacked}
              onClick={() => setConfirmPackOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-green-700 disabled:opacity-50"
            >
              <PackageCheck className="h-4 w-4" />
              Mark as Packed
            </button>
          )}
          {order.orderStatus === 'Packed' &&
            order.fulfillmentType === 'Store Pickup' && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => handleStatusChange('Ready for Pickup')}
                className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
              >
                Ready for Pickup
              </button>
            )}
          {order.orderStatus === 'Packed' &&
            order.fulfillmentType === 'Home Delivery' && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => handleStatusChange('Out for Delivery')}
                className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700"
              >
                Out for Delivery
              </button>
            )}
          {['Packed', 'Ready for Pickup', 'Out for Delivery'].includes(
            order.orderStatus
          ) && (
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => handleStatusChange('Completed')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-green-800 px-4 py-2 text-xs font-bold text-white hover:bg-green-900"
            >
              <CheckCircle2 className="h-4 w-4" />
              Mark Completed
            </button>
          )}
          {!['Completed', 'Cancelled'].includes(order.orderStatus) && (
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => setShowCancelBox((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              <XCircle className="h-4 w-4" />
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Cancel Reason Box */}
      {showCancelBox && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
          <label
            htmlFor="cancel-reason"
            className="block text-sm font-bold text-red-900"
          >
            Cancellation Reason
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id="cancel-reason"
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g., Items out of stock or delivery area unreachable"
              className="flex-1 rounded-xl border border-red-300 bg-white px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => handleStatusChange('Cancelled', cancelReason)}
              className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
            >
              Confirm Cancel
            </button>
          </div>
        </div>
      )}

      {/* Customer Details Card */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900">Customer Details</h2>
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">Full Name</p>
              <p className="font-semibold text-slate-900">{order.customerName}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Phone Number</p>
              <p className="font-semibold text-slate-900">{order.customerPhone}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-slate-500">Address</p>
              <p className="font-medium text-slate-800">
                {order.customerAddress}, {order.city} - {order.pincode}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Landmark</p>
              <p className="text-slate-700">{order.landmark || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">WhatsApp Consent</p>
              <p className="font-medium text-slate-700">
                {order.whatsappConsent ? 'Enabled' : 'Disabled'}
              </p>
            </div>
            {order.instructions && (
              <div className="sm:col-span-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                <strong>Customer Instructions:</strong> {order.instructions}
              </div>
            )}
          </div>
        </div>

        {/* Payment & Delivery Box */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Delivery &amp; Payment
          </h2>
          <div className="mt-3 space-y-3 text-sm">
            <div>
              <label
                htmlFor="delivery-charge-input"
                className="block text-xs font-semibold text-slate-600"
              >
                Delivery Charge (₹)
              </label>
              <input
                id="delivery-charge-input"
                type="number"
                min="0"
                disabled={order.fulfillmentType === 'Store Pickup'}
                value={effectiveDelivery}
                onChange={(e) => setDeliveryCharge(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="payment-status-select"
                className="block text-xs font-semibold text-slate-600"
              >
                Payment Status ({order.paymentMethod})
              </label>
              <select
                id="payment-status-select"
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
                <option value="Failed">Failed</option>
                <option value="Refunded">Refunded</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="txn-id"
                className="block text-xs font-semibold text-slate-600"
              >
                Transaction / Receipt ID
              </label>
              <input
                id="txn-id"
                type="text"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="Optional reference"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                disabled={savingPricing}
                onClick={() => handleSavePricing()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                Save Payment &amp; Delivery
              </button>
              {paymentStatus !== 'Paid' && (
                <button
                  type="button"
                  disabled={savingPricing}
                  onClick={() => handleSavePricing('Paid')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-green-300 bg-green-50 px-4 py-2 text-xs font-bold text-green-800 hover:bg-green-100"
                >
                  <IndianRupee className="h-3.5 w-3.5" />
                  Mark Cash Payment Received
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Product Availability & Pricing Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Products, Availability &amp; Pricing
            </h2>
            <p className="text-xs text-slate-500">
              Enter unit prices and available quantities. Subtotals and Final
              Total update automatically.
            </p>
          </div>
          <button
            type="button"
            disabled={savingProducts}
            onClick={handleSaveProducts}
            className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {savingProducts ? 'Saving...' : 'Save Products & Bill'}
          </button>
        </div>

        <div className="table-wrapper" tabIndex={0} role="region" aria-label="Order products editor">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2.5">Product</th>
                <th className="px-3 py-2.5">Requested</th>
                <th className="px-3 py-2.5">Availability</th>
                <th className="px-3 py-2.5">Avail. Qty</th>
                <th className="px-3 py-2.5">Unit Price (₹)</th>
                <th className="px-3 py-2.5 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((item, idx) => {
                const lineSub =
                  item.availabilityStatus === 'Unavailable'
                    ? 0
                    : Math.round(
                        Number(item.availableQuantity || 0) *
                          Number(item.actualPrice || 0) *
                          100
                      ) / 100;

                return (
                  <tr key={item._id || idx} className="align-top">
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-900">
                        {item.productName}
                      </p>
                      {item.availabilityStatus === 'Substituted' && (
                        <div className="mt-2 space-y-1.5 rounded-lg border border-amber-200 bg-amber-50 p-2">
                          <input
                            type="text"
                            placeholder="Substituted with..."
                            value={item.substitutionDetails?.substitutedWith || ''}
                            onChange={(e) =>
                              handleSubstitutionChange(
                                idx,
                                'substitutedWith',
                                e.target.value
                              )
                            }
                            className="w-full rounded border border-amber-300 bg-white px-2 py-1 text-xs"
                          />
                          <label className="flex items-center gap-1.5 text-xs text-amber-900">
                            <input
                              type="checkbox"
                              checked={Boolean(
                                item.substitutionDetails?.approvedByCustomer
                              )}
                              onChange={(e) =>
                                handleSubstitutionChange(
                                  idx,
                                  'approvedByCustomer',
                                  e.target.checked
                                )
                              }
                            />
                            Customer approved
                          </label>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {item.requestedQuantity} {item.requestedUnit}
                    </td>
                    <td className="px-3 py-3">
                      <select
                        value={item.availabilityStatus}
                        onChange={(e) =>
                          handleProductChange(
                            idx,
                            'availabilityStatus',
                            e.target.value
                          )
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Available">Available</option>
                        <option value="Partial">Partial</option>
                        <option value="Unavailable">Unavailable</option>
                        <option value="Substituted">Substituted</option>
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        step="any"
                        min="0"
                        disabled={item.availabilityStatus === 'Unavailable'}
                        value={item.availableQuantity}
                        onChange={(e) =>
                          handleProductChange(
                            idx,
                            'availableQuantity',
                            e.target.value
                          )
                        }
                        className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs disabled:bg-slate-100"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        step="any"
                        min="0"
                        disabled={item.availabilityStatus === 'Unavailable'}
                        value={item.actualPrice}
                        onChange={(e) =>
                          handleProductChange(idx, 'actualPrice', e.target.value)
                        }
                        className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs disabled:bg-slate-100"
                      />
                    </td>
                    <td className="px-3 py-3 text-right font-bold text-slate-900">
                      {formatCurrency(lineSub)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Notes & Calculated Totals */}
        <div className="mt-6 grid gap-6 border-t border-slate-100 pt-5 md:grid-cols-2">
          <div>
            <label
              htmlFor="internal-notes"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500"
            >
              Internal Shopkeeper Notes
            </label>
            <textarea
              id="internal-notes"
              rows={3}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Private notes about packing, substitutions, or delivery..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-col items-end justify-center space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
            <div className="flex w-full max-w-xs justify-between text-slate-600">
              <span>Product Total</span>
              <span className="font-bold text-slate-900">
                {formatCurrency(computedProductTotal)}
              </span>
            </div>
            <div className="flex w-full max-w-xs justify-between text-slate-600">
              <span>Delivery Charge</span>
              <span className="font-bold text-slate-900">
                {formatCurrency(effectiveDelivery)}
              </span>
            </div>
            <div className="flex w-full max-w-xs justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
              <span>Final Total</span>
              <span className="text-green-700">
                {formatCurrency(computedFinalTotal)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* WhatsApp Notification History */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Bell className="h-4 w-4 text-green-600" />
          WhatsApp Notification Logs
        </h2>
        {notifications.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            No notifications logged for this order yet.
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {n.notificationType.replace(/_/g, ' ').toUpperCase()} →{' '}
                    {n.recipient}
                  </p>
                  <p className="mt-0.5 text-slate-500">
                    {formatDateTime(n.createdAt)}
                    {n.errorMessage ? ` • ${n.errorMessage}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-bold uppercase ${
                      n.status === 'sent'
                        ? 'bg-green-100 text-green-800'
                        : n.status === 'failed'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {n.status}
                  </span>
                  {n.status !== 'sent' && (
                    <button
                      type="button"
                      onClick={() => handleRetryNotification(n._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmPackOpen}
        title={`Mark Order #${order.orderId} as Packed?`}
        message="This will record the packing timestamp and automatically trigger a WhatsApp notification to the customer (if WhatsApp API is configured and consent is enabled)."
        confirmLabel="Mark as Packed"
        onConfirm={() => {
          setConfirmPackOpen(false);
          handleStatusChange('Packed');
        }}
        onCancel={() => setConfirmPackOpen(false)}
      />
    </div>
  );
}
