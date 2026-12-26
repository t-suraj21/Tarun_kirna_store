import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { adminApi } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';

export default function AdminSettings() {
  const { refreshSettings } = useSettings();
  const [form, setForm] = useState(null);
  const [integrations, setIntegrations] = useState({
    whatsappConfigured: false,
    razorpayConfigured: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi
      .getSettings()
      .then((res) => {
        setForm(res.settings);
        setIntegrations(res.integrations || {});
      })
      .catch((err) =>
        toast.error(err.response?.data?.message || 'Failed to load settings')
      )
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        shopName: form.shopName,
        shopAddress: form.shopAddress,
        shopPhone: form.shopPhone,
        shopWhatsApp: form.shopWhatsApp,
        deliveryCharge: Number(form.deliveryCharge || 0),
        minimumOrderAmount: Number(form.minimumOrderAmount || 0),
        pickupEnabled: Boolean(form.pickupEnabled),
        deliveryEnabled: Boolean(form.deliveryEnabled),
        storeHours: form.storeHours,
        deliveryAreaInfo: form.deliveryAreaInfo,
        pickupInstructions: form.pickupInstructions,
        paymentOptions: form.paymentOptions,
      };
      const res = await adminApi.updateSettings(payload);
      setForm(res.settings);
      await refreshSettings();
      toast.success('Store settings saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-green-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Store &amp; Delivery Settings
        </h1>
        <p className="text-sm text-slate-600">
          Configure delivery charges, pickup availability, payment methods, and
          store contact details
        </p>
      </div>

      {/* Integration Status Banner */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          {integrations.whatsappConfigured ? (
            <CheckCircle2 className="h-5 w-5 text-green-600" />
          ) : (
            <AlertCircle className="h-5 w-5 text-amber-600" />
          )}
          <div>
            <p className="text-sm font-bold text-slate-900">
              WhatsApp Business Cloud API
            </p>
            <p className="text-xs text-slate-500">
              {integrations.whatsappConfigured
                ? 'Configured and ready to send live messages'
                : 'Not configured in backend .env (notifications will log as unavailable)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          {integrations.razorpayConfigured ? (
            <CheckCircle2 className="h-5 w-5 text-green-600" />
          ) : (
            <AlertCircle className="h-5 w-5 text-amber-600" />
          )}
          <div>
            <p className="text-sm font-bold text-slate-900">
              Razorpay Payment Gateway
            </p>
            <p className="text-xs text-slate-500">
              {integrations.razorpayConfigured
                ? 'Configured for online payments'
                : 'Not configured in backend .env (Cash options remain active)'}
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="shopName"
              className="block text-sm font-semibold text-slate-800"
            >
              Shop Name
            </label>
            <input
              id="shopName"
              type="text"
              required
              value={form.shopName}
              onChange={(e) => setForm({ ...form, shopName: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="storeHours"
              className="block text-sm font-semibold text-slate-800"
            >
              Store Hours
            </label>
            <input
              id="storeHours"
              type="text"
              value={form.storeHours || ''}
              onChange={(e) => setForm({ ...form, storeHours: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="shopPhone"
              className="block text-sm font-semibold text-slate-800"
            >
              Shop Phone Number
            </label>
            <input
              id="shopPhone"
              type="text"
              required
              value={form.shopPhone}
              onChange={(e) => setForm({ ...form, shopPhone: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="shopWhatsApp"
              className="block text-sm font-semibold text-slate-800"
            >
              Shopkeeper WhatsApp Number (with country code)
            </label>
            <input
              id="shopWhatsApp"
              type="text"
              required
              value={form.shopWhatsApp}
              onChange={(e) =>
                setForm({ ...form, shopWhatsApp: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="shopAddress"
              className="block text-sm font-semibold text-slate-800"
            >
              Store Address
            </label>
            <textarea
              id="shopAddress"
              rows={2}
              required
              value={form.shopAddress}
              onChange={(e) =>
                setForm({ ...form, shopAddress: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="deliveryCharge"
              className="block text-sm font-semibold text-slate-800"
            >
              Fixed Home Delivery Charge (₹)
            </label>
            <input
              id="deliveryCharge"
              type="number"
              min="0"
              value={form.deliveryCharge}
              onChange={(e) =>
                setForm({ ...form, deliveryCharge: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="minimumOrderAmount"
              className="block text-sm font-semibold text-slate-800"
            >
              Minimum Order Amount (₹)
            </label>
            <input
              id="minimumOrderAmount"
              type="number"
              min="0"
              value={form.minimumOrderAmount}
              onChange={(e) =>
                setForm({ ...form, minimumOrderAmount: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="deliveryAreaInfo"
              className="block text-sm font-semibold text-slate-800"
            >
              Delivery Availability Information
            </label>
            <input
              id="deliveryAreaInfo"
              type="text"
              value={form.deliveryAreaInfo || ''}
              onChange={(e) =>
                setForm({ ...form, deliveryAreaInfo: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="pickupInstructions"
              className="block text-sm font-semibold text-slate-800"
            >
              Store Pickup Instructions
            </label>
            <input
              id="pickupInstructions"
              type="text"
              value={form.pickupInstructions || ''}
              onChange={(e) =>
                setForm({ ...form, pickupInstructions: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        {/* Fulfillment & Payment Toggles */}
        <div className="grid gap-6 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <div className="space-y-3">
            <p className="text-sm font-bold text-slate-900">
              Fulfillment Options
            </p>
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(form.pickupEnabled)}
                onChange={(e) =>
                  setForm({ ...form, pickupEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-green-600"
              />
              Enable Store Pickup
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(form.deliveryEnabled)}
                onChange={(e) =>
                  setForm({ ...form, deliveryEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-green-600"
              />
              Enable Home Delivery
            </label>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-bold text-slate-900">Payment Options</p>
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(form.paymentOptions?.cashOnPickup)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    paymentOptions: {
                      ...form.paymentOptions,
                      cashOnPickup: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 accent-green-600"
              />
              Cash on Pickup
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(form.paymentOptions?.cashOnDelivery)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    paymentOptions: {
                      ...form.paymentOptions,
                      cashOnDelivery: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 accent-green-600"
              />
              Cash on Delivery
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(form.paymentOptions?.razorpayEnabled)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    paymentOptions: {
                      ...form.paymentOptions,
                      razorpayEnabled: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 accent-green-600"
              />
              Enable Online Payment (Razorpay)
            </label>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-5">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-green-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
