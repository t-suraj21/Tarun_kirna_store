import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  Plus,
  Trash2,
  Store,
  Truck,
  ShoppingBag,
  CheckCircle2,
  User,
  AlertCircle,
} from 'lucide-react';
import { publicApi } from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { SUPPORTED_UNITS, formatCurrency } from '../utils/constants';

const QUICK_SUGGESTIONS = [
  { productName: 'Rice', requestedQuantity: 5, requestedUnit: 'kg' },
  { productName: 'Sugar', requestedQuantity: 2, requestedUnit: 'kg' },
  { productName: 'Milk', requestedQuantity: 2, requestedUnit: 'L' },
  { productName: 'Wheat Flour (Atta)', requestedQuantity: 5, requestedUnit: 'kg' },
  { productName: 'Cooking Oil', requestedQuantity: 1, requestedUnit: 'L' },
];

export default function PlaceOrder() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const [submitting, setSubmitting] = useState(false);

  // Unique idempotency key per form session to prevent duplicate submissions
  const idempotencyKey = useMemo(
    () =>
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `ord_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    []
  );

  const defaultFulfillment = settings.deliveryEnabled
    ? 'Home Delivery'
    : 'Store Pickup';

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    mode: 'onBlur',
    defaultValues: {
      customerName: '',
      customerPhone: '',
      customerAddress: '',
      city: '',
      pincode: '',
      landmark: '',
      instructions: '',
      fulfillmentType: defaultFulfillment,
      paymentMethod:
        defaultFulfillment === 'Store Pickup'
          ? 'Cash on Pickup'
          : 'Cash on Delivery',
      whatsappConsent: true,
      products: [{ productName: '', requestedQuantity: 1, requestedUnit: 'kg' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'products',
  });

  const watchedValues = watch();
  const fulfillmentType = watchedValues.fulfillmentType;
  const deliveryCharge =
    fulfillmentType === 'Home Delivery' ? Number(settings.deliveryCharge || 0) : 0;

  const handleFulfillmentChange = (type) => {
    setValue('fulfillmentType', type);
    setValue(
      'paymentMethod',
      type === 'Store Pickup' ? 'Cash on Pickup' : 'Cash on Delivery'
    );
  };

  const handleQuickAdd = (item) => {
    // If first row is completely empty, replace it; otherwise append
    if (
      fields.length === 1 &&
      !watchedValues.products?.[0]?.productName?.trim()
    ) {
      setValue('products.0.productName', item.productName);
      setValue('products.0.requestedQuantity', item.requestedQuantity);
      setValue('products.0.requestedUnit', item.requestedUnit);
    } else {
      append(item);
    }
  };

  const onSubmit = async (data) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const payload = {
        ...data,
        products: data.products.map((p) => ({
          productName: p.productName.trim(),
          requestedQuantity: Number(p.requestedQuantity),
          requestedUnit: p.requestedUnit,
        })),
        idempotencyKey,
      };

      const res = await publicApi.createOrder(payload);
      toast.success(`Order #${res.order.orderId} placed successfully!`);
      navigate(
        `/order-confirmation/${res.order.orderId}?phone=${encodeURIComponent(
          res.order.customerPhone
        )}`,
        { state: { order: res.order } }
      );
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        'Could not place your order. Please check your details and try again.';
      toast.error(msg);
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 block w-full min-h-[48px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20';

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Place Your Grocery Order
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
          No account required. Enter your details, add any grocery items you
          need, and choose Store Pickup or Home Delivery.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-8"
        aria-label="Grocery order form"
      >
        {/* SECTION 1: CUSTOMER INFORMATION */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
          <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-700">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                1. Customer Information
              </h2>
              <p className="text-xs text-slate-500">
                Used for order confirmation, delivery, and WhatsApp updates
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="customerName"
                className="block text-sm font-semibold text-slate-800"
              >
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="customerName"
                type="text"
                autoComplete="name"
                placeholder="e.g., Rahul Kumar"
                aria-invalid={errors.customerName ? 'true' : 'false'}
                className={inputClass}
                {...register('customerName', {
                  required: 'Full name is required',
                  minLength: {
                    value: 2,
                    message: 'Name must be at least 2 characters',
                  },
                })}
              />
              {errors.customerName && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {errors.customerName.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="customerPhone"
                className="block text-sm font-semibold text-slate-800"
              >
                Mobile Number (WhatsApp) <span className="text-red-600">*</span>
              </label>
              <input
                id="customerPhone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="10-digit mobile number"
                aria-invalid={errors.customerPhone ? 'true' : 'false'}
                className={inputClass}
                {...register('customerPhone', {
                  required: 'Mobile number is required',
                  pattern: {
                    value: /^(\+91[\s-]?)?[0]?[6-9]\d{9}$|^\d{10,15}$/,
                    message: 'Enter a valid 10-digit mobile number',
                  },
                })}
              />
              {errors.customerPhone && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {errors.customerPhone.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="customerAddress"
                className="block text-sm font-semibold text-slate-800"
              >
                Complete Address <span className="text-red-600">*</span>
              </label>
              <textarea
                id="customerAddress"
                rows={2}
                autoComplete="street-address"
                placeholder="House/Flat No., Street, Colony / Mohalla"
                aria-invalid={errors.customerAddress ? 'true' : 'false'}
                className={`${inputClass} min-h-[76px]`}
                {...register('customerAddress', {
                  required: 'Complete address is required',
                  minLength: {
                    value: 5,
                    message: 'Please enter a complete address',
                  },
                })}
              />
              {errors.customerAddress && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {errors.customerAddress.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="city"
                className="block text-sm font-semibold text-slate-800"
              >
                City <span className="text-red-600">*</span>
              </label>
              <input
                id="city"
                type="text"
                autoComplete="address-level2"
                placeholder="e.g., Guna"
                aria-invalid={errors.city ? 'true' : 'false'}
                className={inputClass}
                {...register('city', {
                  required: 'City is required',
                  minLength: { value: 2, message: 'Enter a valid city name' },
                })}
              />
              {errors.city && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {errors.city.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="pincode"
                className="block text-sm font-semibold text-slate-800"
              >
                Pincode <span className="text-red-600">*</span>
              </label>
              <input
                id="pincode"
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                placeholder="6-digit pincode"
                aria-invalid={errors.pincode ? 'true' : 'false'}
                className={inputClass}
                {...register('pincode', {
                  required: 'Pincode is required',
                  pattern: {
                    value: /^\d{6}$/,
                    message: 'Pincode must be a 6-digit number',
                  },
                })}
              />
              {errors.pincode && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {errors.pincode.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="landmark"
                className="block text-sm font-semibold text-slate-800"
              >
                Landmark <span className="text-xs font-normal text-slate-500">(Optional)</span>
              </label>
              <input
                id="landmark"
                type="text"
                placeholder="Near temple, school, or shop"
                className={inputClass}
                {...register('landmark')}
              />
            </div>

            <div>
              <label
                htmlFor="instructions"
                className="block text-sm font-semibold text-slate-800"
              >
                Additional Instructions{' '}
                <span className="text-xs font-normal text-slate-500">(Optional)</span>
              </label>
              <input
                id="instructions"
                type="text"
                placeholder="e.g., Call before delivery, brand preference"
                className={inputClass}
                {...register('instructions')}
              />
            </div>
          </div>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-green-100 bg-green-50/50 p-3.5">
            <input
              id="whatsappConsent"
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-green-600"
              {...register('whatsappConsent')}
            />
            <label htmlFor="whatsappConsent" className="text-sm text-slate-700">
              Send me automatic WhatsApp notifications when my order is accepted,
              packed, and ready for pickup/delivery.
            </label>
          </div>
        </section>

        {/* SECTION 2: MANUALLY ADD GROCERY PRODUCTS */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-700">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  2. Add Grocery Products Manually
                </h2>
                <p className="text-xs text-slate-500">
                  Type any product you need — no fixed catalog restrictions
                </p>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {fields.length} {fields.length === 1 ? 'item' : 'items'} added
            </span>
          </div>

          {/* Quick-add helper chips */}
          <div className="mb-5">
            <span className="mr-2 text-xs font-semibold text-slate-500">
              Quick examples:
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {QUICK_SUGGESTIONS.map((item) => (
                <button
                  key={item.productName}
                  type="button"
                  onClick={() => handleQuickAdd(item)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-green-300 hover:bg-green-50 hover:text-green-800"
                >
                  + {item.productName} ({item.requestedQuantity} {item.requestedUnit})
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {fields.map((field, index) => (
              <div
                key={field.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Product #{index + 1}
                  </span>
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      aria-label={`Remove product ${index + 1}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label
                      htmlFor={`product-name-${index}`}
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Product Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id={`product-name-${index}`}
                      type="text"
                      placeholder="e.g., Basmati Rice, Toor Dal, Amul Milk"
                      className={inputClass}
                      {...register(`products.${index}.productName`, {
                        required: 'Product name is required',
                      })}
                    />
                    {errors.products?.[index]?.productName && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {errors.products[index].productName.message}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-3">
                    <label
                      htmlFor={`product-qty-${index}`}
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Quantity <span className="text-red-600">*</span>
                    </label>
                    <input
                      id={`product-qty-${index}`}
                      type="number"
                      step="any"
                      min="0.01"
                      placeholder="e.g., 5"
                      className={inputClass}
                      {...register(`products.${index}.requestedQuantity`, {
                        required: 'Quantity required',
                        min: { value: 0.01, message: 'Must be > 0' },
                      })}
                    />
                    {errors.products?.[index]?.requestedQuantity && (
                      <p role="alert" className="mt-1 text-xs text-red-600">
                        {errors.products[index].requestedQuantity.message}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-3">
                    <label
                      htmlFor={`product-unit-${index}`}
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Unit <span className="text-red-600">*</span>
                    </label>
                    <select
                      id={`product-unit-${index}`}
                      className={inputClass}
                      {...register(`products.${index}.requestedUnit`, {
                        required: true,
                      })}
                    >
                      {SUPPORTED_UNITS.map((u) => (
                        <option key={u.value} value={u.value}>
                          {u.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              append({ productName: '', requestedQuantity: 1, requestedUnit: 'kg' })
            }
            className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-dashed border-green-400 bg-green-50/50 px-5 py-2.5 text-sm font-bold text-green-700 transition hover:bg-green-100"
          >
            <Plus className="h-4 w-4" />
            Add Another Product
          </button>
        </section>

        {/* SECTION 3: ORDER FULFILLMENT */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
          <div className="mb-5 border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">
              3. Choose Fulfillment Method
            </h2>
            <p className="text-xs text-slate-500">
              Select Store Pickup or Home Delivery
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {settings.pickupEnabled && (
              <label
                className={`flex cursor-pointer flex-col rounded-2xl border-2 p-4 transition ${
                  fulfillmentType === 'Store Pickup'
                    ? 'border-green-600 bg-green-50/60'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="fulfillmentType"
                      value="Store Pickup"
                      checked={fulfillmentType === 'Store Pickup'}
                      onChange={() => handleFulfillmentChange('Store Pickup')}
                      className="h-4 w-4 accent-green-600"
                    />
                    <Store className="h-5 w-5 text-green-700" />
                    <span className="font-bold text-slate-900">Store Pickup</span>
                  </div>
                  <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-bold text-green-800">
                    FREE
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                  <strong>Store Address:</strong> {settings.shopAddress}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {settings.pickupInstructions}
                </p>
              </label>
            )}

            {settings.deliveryEnabled && (
              <label
                className={`flex cursor-pointer flex-col rounded-2xl border-2 p-4 transition ${
                  fulfillmentType === 'Home Delivery'
                    ? 'border-green-600 bg-green-50/60'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="fulfillmentType"
                      value="Home Delivery"
                      checked={fulfillmentType === 'Home Delivery'}
                      onChange={() => handleFulfillmentChange('Home Delivery')}
                      className="h-4 w-4 accent-green-600"
                    />
                    <Truck className="h-5 w-5 text-green-700" />
                    <span className="font-bold text-slate-900">Home Delivery</span>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-800">
                    {formatCurrency(settings.deliveryCharge)}
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                  {settings.deliveryAreaInfo}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Final payable amount is calculated once the shopkeeper enters product prices.
                </p>
              </label>
            )}
          </div>

          {/* Payment Preference */}
          <div className="mt-6">
            <p className="text-sm font-semibold text-slate-800">
              Preferred Payment Method
            </p>
            <div className="mt-2.5 flex flex-wrap gap-3">
              {fulfillmentType === 'Store Pickup' &&
                settings.paymentOptions?.cashOnPickup && (
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium">
                    <input
                      type="radio"
                      value="Cash on Pickup"
                      {...register('paymentMethod')}
                      className="accent-green-600"
                    />
                    Cash on Pickup
                  </label>
                )}
              {fulfillmentType === 'Home Delivery' &&
                settings.paymentOptions?.cashOnDelivery && (
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium">
                    <input
                      type="radio"
                      value="Cash on Delivery"
                      {...register('paymentMethod')}
                      className="accent-green-600"
                    />
                    Cash on Delivery
                  </label>
                )}
              {settings.paymentOptions?.razorpayEnabled && (
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium">
                  <input
                    type="radio"
                    value="Online (Razorpay)"
                    {...register('paymentMethod')}
                    className="accent-green-600"
                  />
                  Online Payment (Razorpay — pay once bill is ready)
                </label>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 4: ORDER SUMMARY & SUBMISSION */}
        <section className="rounded-2xl border border-green-200 bg-white p-5 shadow-xs sm:p-7">
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            <h2 className="text-lg font-bold text-slate-900">
              4. Review Order Summary
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4 text-sm">
              <p className="font-bold text-slate-900">Customer &amp; Delivery</p>
              <p className="mt-2 text-slate-700">
                <span className="font-medium">Name:</span>{' '}
                {watchedValues.customerName || '—'}
              </p>
              <p className="mt-1 text-slate-700">
                <span className="font-medium">Phone:</span>{' '}
                {watchedValues.customerPhone || '—'}
              </p>
              <p className="mt-1 text-slate-700">
                <span className="font-medium">Address:</span>{' '}
                {watchedValues.customerAddress
                  ? `${watchedValues.customerAddress}, ${watchedValues.city || ''} ${watchedValues.pincode || ''}`
                  : '—'}
              </p>
              <p className="mt-1 text-slate-700">
                <span className="font-medium">Fulfillment:</span>{' '}
                <span className="font-semibold text-green-700">
                  {fulfillmentType}
                </span>
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 text-sm">
              <p className="font-bold text-slate-900">
                Grocery Items ({watchedValues.products?.length || 0})
              </p>
              <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto text-slate-700">
                {(watchedValues.products || []).map((p, i) => (
                  <li key={i} className="flex justify-between gap-2">
                    <span className="truncate">
                      {i + 1}. {p.productName || '(Not entered)'}
                    </span>
                    <span className="shrink-0 font-semibold">
                      {p.requestedQuantity || 0} {p.requestedUnit}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 border-t border-slate-200 pt-2.5">
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Charge</span>
                  <span className="font-semibold text-slate-900">
                    {deliveryCharge === 0 ? 'Free (₹0)' : formatCurrency(deliveryCharge)}
                  </span>
                </div>
                <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  Item prices will be added by the shopkeeper when packing your order.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row">
            <p className="text-xs text-slate-500">
              By placing this order, you confirm your grocery list and contact details.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-8 py-3 text-base font-bold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {submitting ? 'Placing Order...' : 'Place Order'}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
