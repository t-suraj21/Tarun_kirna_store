import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ClipboardList,
  PackageCheck,
  Store,
  Truck,
  MessageCircle,
  Phone,
  MapPin,
  CheckCircle2,
  Search,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { formatCurrency } from '../utils/constants';

export default function Home() {
  const { settings } = useSettings();
  const whatsappHref = `https://wa.me/${(settings.shopWhatsApp || '').replace(/\D/g, '')}?text=${encodeURIComponent(
    `Hello ${settings.shopName}, I have a query about placing a grocery order.`
  )}`;

  const steps = [
    {
      num: '01',
      title: 'Enter Your Details',
      desc: 'No account or login needed. Just enter your name, mobile number, and delivery address.',
      icon: ClipboardList,
    },
    {
      num: '02',
      title: 'Type Any Grocery Item',
      desc: 'Add rice, sugar, milk, spices, or any brand you want with exact quantities and units.',
      icon: CheckCircle2,
    },
    {
      num: '03',
      title: 'We Pack & Confirm Price',
      desc: 'Our shopkeeper checks item availability, packs your order, and updates the final bill.',
      icon: PackageCheck,
    },
    {
      num: '04',
      title: 'WhatsApp Ready Alert',
      desc: 'Get an automatic WhatsApp alert the moment your order is packed for pickup or delivery.',
      icon: MessageCircle,
    },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-green-100 bg-gradient-to-b from-green-50 via-white to-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-100/70 px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-green-800">
              No Registration Required • Fast Kirana Ordering
            </span>
            <h1 className="font-display mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Order Your Daily Groceries <span className="text-green-600">Without Limits</span>
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              Write your own grocery list—any product, any brand, any quantity.
              Choose convenient <strong>Store Pickup</strong> or{' '}
              <strong>Home Delivery</strong> from {settings.shopName} and receive
              instant WhatsApp updates when your bag is packed.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/order"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3 text-base font-bold text-white shadow-sm transition hover:bg-green-700 sm:w-auto"
              >
                Place Your Order
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                to="/track"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
              >
                <Search className="h-4 w-4" />
                Track Existing Order
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="text-center">
          <h2 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            How Ordering Works
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Simple 4-step process designed for neighbourhood grocery shopping
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-green-300"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-600">
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="font-display text-xl font-extrabold text-slate-200">
                    {step.num}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Store Pickup vs Home Delivery */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="text-center">
            <h2 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Store Pickup &amp; Home Delivery
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Choose the fulfillment option that suits your schedule
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {/* Store Pickup */}
            <div className="rounded-2xl border border-green-200 bg-green-50/40 p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-600 text-white">
                  <Store className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Store Pickup</h3>
                  <span className="text-xs font-bold uppercase tracking-wide text-green-700">
                    Zero Delivery Charge (₹0)
                  </span>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-700">
                {settings.pickupInstructions}
              </p>
              <div className="mt-4 rounded-xl border border-green-200 bg-white p-4 text-sm text-slate-700">
                <p className="font-semibold text-slate-900">Store Address:</p>
                <p className="mt-1">{settings.shopAddress}</p>
                <p className="mt-2 text-xs font-medium text-green-700">
                  Timings: {settings.storeHours}
                </p>
              </div>
            </div>

            {/* Home Delivery */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <Truck className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Home Delivery</h3>
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                    Delivery Charge: {formatCurrency(settings.deliveryCharge)}
                  </span>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-700">
                {settings.deliveryAreaInfo}
              </p>
              <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
                <p className="font-semibold text-slate-900">Delivery Billing:</p>
                <p className="mt-1">
                  Your final payable amount (Product Total +{' '}
                  {formatCurrency(settings.deliveryCharge)} delivery fee) is
                  calculated once the shopkeeper confirms item prices.
                </p>
                {settings.minimumOrderAmount > 0 && (
                  <p className="mt-2 text-xs font-medium text-slate-500">
                    Recommended minimum order: {formatCurrency(settings.minimumOrderAmount)}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact & WhatsApp CTA */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-green-700 p-8 text-white shadow-sm md:flex-row md:items-center sm:p-10">
          <div>
            <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
              Need Help With Your Grocery List?
            </h2>
            <p className="mt-2 max-w-xl text-sm text-green-100 sm:text-base">
              Reach out to {settings.shopName} directly on WhatsApp or call us for
              bulk orders, availability checks, or delivery questions.
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-sm text-green-50">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-4 w-4" />
                {settings.shopPhone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {settings.shopAddress}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-green-800 shadow-sm hover:bg-green-50"
            >
              <MessageCircle className="h-5 w-5" />
              WhatsApp Store
            </a>
            <Link
              to="/order"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-green-400 bg-green-600 px-5 py-3 text-sm font-bold text-white hover:bg-green-500"
            >
              Start Order
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
