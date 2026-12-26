import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Search,
  CheckCircle2,
  Clock,
  Package,
  Truck,
  Store,
  XCircle,
  CreditCard,
} from 'lucide-react';
import { publicApi } from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { formatCurrency, formatDateTime } from '../utils/constants';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadge';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function TrackOrder() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings } = useSettings();

  const [orderIdInput, setOrderIdInput] = useState(
    searchParams.get('orderId') || ''
  );
  const [phoneInput, setPhoneInput] = useState(searchParams.get('phone') || '');
  const [order, setOrder] = useState(null);
  const [storeInfo, setStoreInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);

  const fetchOrder = async (oid, ph) => {
    if (!oid.trim() || !ph.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await publicApi.trackOrder(oid.trim(), ph.trim());
      setOrder(data.order);
      setStoreInfo(data.storeInfo);
    } catch (err) {
      setOrder(null);
      setError(
        err.response?.data?.message ||
          'No order found matching this Order ID and mobile number.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const oid = searchParams.get('orderId');
    const ph = searchParams.get('phone');
    if (oid && ph) {
      fetchOrder(oid, ph);
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!orderIdInput.trim() || !phoneInput.trim()) {
      setError('Please enter both Order ID and registered mobile number.');
      return;
    }
    setSearchParams({ orderId: orderIdInput.trim(), phone: phoneInput.trim() });
    fetchOrder(orderIdInput, phoneInput);
  };

  const handleRazorpayPayment = async () => {
    if (!order) return;
    setPaying(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        toast.error('Unable to load Razorpay Checkout. Check your connection.');
        return;
      }

      const rzpData = await publicApi.createPaymentOrder({
        orderId: order.orderId,
        phone: order.customerPhone,
      });

      const options = {
        key: rzpData.keyId,
        amount: rzpData.amount,
        currency: rzpData.currency,
        name: settings.shopName,
        description: `Grocery Order #${order.orderId}`,
        order_id: rzpData.razorpayOrderId,
        prefill: {
          name: order.customerName,
          contact: order.customerPhone,
        },
        theme: { color: '#16a34a' },
        handler: async (response) => {
          try {
            await publicApi.verifyPayment({
              orderId: order.orderId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success('Payment verified successfully!');
            fetchOrder(order.orderId, order.customerPhone);
          } catch (err) {
            toast.error(
              err.response?.data?.message || 'Payment verification failed'
            );
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Could not initiate online payment.'
      );
    } finally {
      setPaying(false);
    }
  };

  const getStepsForOrder = (ord) => {
    const finalStep =
      ord.fulfillmentType === 'Store Pickup'
        ? 'Ready for Pickup'
        : 'Out for Delivery';
    return ['New Order', 'Accepted', 'Packing', 'Packed', finalStep, 'Completed'];
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8 text-center">
        <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Track Your Grocery Order
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Enter your Order ID and registered mobile number to check live packing
          and delivery status.
        </p>
      </div>

      {/* Search Form */}
      <search>
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-5">
              <label
                htmlFor="track-order-id"
                className="block text-sm font-semibold text-slate-800"
              >
                Order ID
              </label>
              <input
                id="track-order-id"
                type="text"
                required
                placeholder="e.g., ORD1001"
                value={orderIdInput}
                onChange={(e) => setOrderIdInput(e.target.value)}
                className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base uppercase focus:border-green-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="track-phone"
                className="block text-sm font-semibold text-slate-800"
              >
                Registered Mobile Number
              </label>
              <input
                id="track-phone"
                type="tel"
                inputMode="tel"
                required
                placeholder="10-digit mobile number"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-green-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-60"
              >
                <Search className="h-4 w-4" />
                {loading ? '...' : 'Track'}
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm font-medium text-red-600">
              {error}
            </p>
          )}
        </form>
      </search>

      {/* Order Details Result */}
      {order && (
        <div className="mt-8 space-y-6">
          {/* Header Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Order Reference
                </p>
                <h2 className="font-display text-2xl font-extrabold text-slate-900">
                  #{order.orderId}
                </h2>
                <p className="text-xs text-slate-500">
                  Placed on {formatDateTime(order.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <OrderStatusBadge status={order.orderStatus} />
                <PaymentStatusBadge status={order.paymentStatus} />
              </div>
            </div>

            {/* Visual Progress Tracker */}
            {order.orderStatus === 'Cancelled' ? (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div>
                  <p className="font-bold">This order was cancelled</p>
                  {order.cancellationReason && (
                    <p className="mt-0.5 text-red-700">
                      Reason: {order.cancellationReason}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-6">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Order Progress
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                  {getStepsForOrder(order).map((stepName, idx) => {
                    const steps = getStepsForOrder(order);
                    const currentIdx = steps.indexOf(order.orderStatus);
                    const effectiveIdx =
                      currentIdx === -1 && order.orderStatus === 'Packed'
                        ? 3
                        : currentIdx;
                    const isDone = idx <= effectiveIdx;
                    const isCurrent = idx === effectiveIdx;

                    return (
                      <div
                        key={stepName}
                        className={`flex flex-col items-center rounded-xl border p-3 text-center ${
                          isCurrent
                            ? 'border-green-600 bg-green-50 text-green-800'
                            : isDone
                            ? 'border-green-200 bg-green-50/40 text-green-700'
                            : 'border-slate-200 bg-slate-50 text-slate-400'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                        ) : (
                          <Clock className="h-5 w-5" />
                        )}
                        <span className="mt-1.5 text-xs font-semibold leading-tight">
                          {stepName}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Info Grid */}
            <div className="mt-6 grid gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="font-bold text-slate-900">Customer &amp; Delivery</p>
                <p className="mt-1 text-slate-700">{order.customerName}</p>
                <p className="text-slate-600">
                  {order.customerAddress}, {order.city} - {order.pincode}
                </p>
                {order.landmark && (
                  <p className="text-xs text-slate-500">Landmark: {order.landmark}</p>
                )}
              </div>
              <div>
                <p className="font-bold text-slate-900">Fulfillment &amp; Billing</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-green-700">
                  {order.fulfillmentType === 'Store Pickup' ? (
                    <Store className="h-4 w-4" />
                  ) : (
                    <Truck className="h-4 w-4" />
                  )}
                  {order.fulfillmentType}
                </p>
                <p className="mt-1 text-slate-600">
                  Payment: {order.paymentMethod} ({order.paymentStatus})
                </p>
                {storeInfo && order.fulfillmentType === 'Store Pickup' && (
                  <p className="mt-1 text-xs text-slate-500">
                    Pickup at: {storeInfo.shopAddress}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Product List & Bill */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Package className="h-5 w-5 text-green-600" />
              Grocery Items ({order.products.length})
            </h3>

            <div className="table-wrapper mt-4" tabIndex={0} role="region" aria-label="Order items">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Product</th>
                    <th className="px-3 py-2.5">Requested</th>
                    <th className="px-3 py-2.5">Available</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {order.products.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-3 font-medium text-slate-900">
                        {item.productName}
                        {item.substitutionDetails?.substitutedWith && (
                          <p className="text-xs text-amber-700">
                            Substituted with: {item.substitutionDetails.substitutedWith}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {item.requestedQuantity} {item.requestedUnit}
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {item.availableQuantity !== null &&
                        item.availableQuantity !== undefined
                          ? `${item.availableQuantity} ${item.requestedUnit}`
                          : '—'}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            item.availabilityStatus === 'Unavailable'
                              ? 'bg-red-50 text-red-700'
                              : item.availabilityStatus === 'Available'
                              ? 'bg-green-50 text-green-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {item.availabilityStatus}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-slate-900">
                        {item.subtotal > 0 ? formatCurrency(item.subtotal) : 'Pending'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex flex-col items-end space-y-1.5 border-t border-slate-100 pt-4 text-sm">
              <div className="flex w-full max-w-xs justify-between text-slate-600">
                <span>Product Subtotal</span>
                <span className="font-semibold text-slate-900">
                  {order.subtotal > 0 ? formatCurrency(order.subtotal) : 'Pending'}
                </span>
              </div>
              <div className="flex w-full max-w-xs justify-between text-slate-600">
                <span>Delivery Charge</span>
                <span className="font-semibold text-slate-900">
                  {order.deliveryCharge === 0
                    ? 'Free (₹0)'
                    : formatCurrency(order.deliveryCharge)}
                </span>
              </div>
              <div className="flex w-full max-w-xs justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                <span>Final Total</span>
                <span className="text-green-700">
                  {order.subtotal > 0 || order.deliveryCharge > 0
                    ? formatCurrency(order.totalAmount)
                    : 'Awaiting Billing'}
                </span>
              </div>

              {settings.paymentOptions?.razorpayEnabled &&
                order.paymentStatus !== 'Paid' &&
                order.orderStatus !== 'Cancelled' &&
                order.totalAmount > 0 && (
                  <button
                    type="button"
                    onClick={handleRazorpayPayment}
                    disabled={paying}
                    className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-60"
                  >
                    <CreditCard className="h-4 w-4" />
                    {paying
                      ? 'Opening Checkout...'
                      : `Pay ${formatCurrency(order.totalAmount)} Online`}
                  </button>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
