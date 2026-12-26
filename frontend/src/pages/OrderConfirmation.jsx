import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  Package,
  Search,
  ShoppingBag,
  Store,
  Truck,
} from 'lucide-react';
import { publicApi } from '../services/api';
import { formatCurrency, formatDateTime } from '../utils/constants';
import { OrderStatusBadge } from '../components/StatusBadge';

export default function OrderConfirmation() {
  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const phone = searchParams.get('phone') || location.state?.order?.customerPhone || '';

  const [order, setOrder] = useState(location.state?.order || null);
  const [storeInfo, setStoreInfo] = useState(null);
  const [loading, setLoading] = useState(!location.state?.order);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId || !phone) {
      setLoading(false);
      if (!order) setError('Missing order verification details.');
      return;
    }

    publicApi
      .getConfirmation(orderId, phone)
      .then((data) => {
        setOrder(data.order);
        setStoreInfo(data.storeInfo);
      })
      .catch((err) => {
        if (!order) {
          setError(
            err.response?.data?.message || 'Unable to load order confirmation.'
          );
        }
      })
      .finally(() => setLoading(false));
  }, [orderId, phone]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-green-600 border-t-transparent" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">
          Order Confirmation Unavailable
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {error || 'Please use Order Tracking with your Order ID and mobile number.'}
        </p>
        <Link
          to="/track"
          className="mt-6 inline-flex rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
        >
          Go to Order Tracking
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-green-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="font-display mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Order Placed Successfully!
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Thank you, <strong>{order.customerName}</strong>. Our shopkeeper has
            been notified and will start reviewing your grocery list shortly.
          </p>

          <div className="mt-5 inline-flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 px-5 py-3">
            <span className="text-xs font-bold uppercase tracking-wider text-green-800">
              Order ID
            </span>
            <span className="font-display text-xl font-extrabold text-green-700">
              #{order.orderId}
            </span>
            <OrderStatusBadge status={order.orderStatus} />
          </div>
        </div>

        <div className="mt-8 grid gap-4 rounded-2xl bg-slate-50 p-5 text-sm sm:grid-cols-2">
          <div>
            <p className="font-bold text-slate-900">Customer Details</p>
            <p className="mt-1.5 text-slate-700">{order.customerName}</p>
            <p className="text-slate-600">{order.customerPhone}</p>
            <p className="mt-1 text-slate-600">
              {order.customerAddress}, {order.city} - {order.pincode}
            </p>
          </div>
          <div>
            <p className="font-bold text-slate-900">Fulfillment &amp; Payment</p>
            <p className="mt-1.5 flex items-center gap-1.5 font-semibold text-green-700">
              {order.fulfillmentType === 'Store Pickup' ? (
                <Store className="h-4 w-4" />
              ) : (
                <Truck className="h-4 w-4" />
              )}
              {order.fulfillmentType}
            </p>
            <p className="mt-1 text-slate-600">
              Delivery Charge:{' '}
              {order.deliveryCharge === 0
                ? 'Free (₹0)'
                : formatCurrency(order.deliveryCharge)}
            </p>
            <p className="mt-1 text-slate-600">
              Payment Method: {order.paymentMethod}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Placed on {formatDateTime(order.createdAt)}
            </p>
          </div>
        </div>

        {storeInfo && order.fulfillmentType === 'Store Pickup' && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-green-100 bg-green-50/50 p-4 text-sm text-slate-700">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />
            <div>
              <p className="font-semibold text-slate-900">Pickup Store Address</p>
              <p>{storeInfo.shopAddress}</p>
            </div>
          </div>
        )}

        <div className="mt-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <ShoppingBag className="h-4 w-4 text-green-600" />
            Requested Grocery Items ({order.products.length})
          </h2>
          <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
            {order.products.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <span className="font-medium text-slate-800">
                  {idx + 1}. {item.productName}
                </span>
                <span className="font-semibold text-slate-700">
                  {item.requestedQuantity} {item.requestedUnit}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to={`/track?orderId=${encodeURIComponent(order.orderId)}&phone=${encodeURIComponent(
              order.customerPhone
            )}`}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3 text-sm font-bold text-white hover:bg-green-700"
          >
            <Search className="h-4 w-4" />
            Track Order Status
          </Link>
          <Link
            to="/order"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Package className="h-4 w-4" />
            Place Another Order
          </Link>
        </div>
      </div>
    </div>
  );
}
