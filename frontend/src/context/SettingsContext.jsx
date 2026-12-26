import { createContext, useContext, useEffect, useState } from 'react';
import { publicApi } from '../services/api';

const SettingsContext = createContext(null);

const DEFAULT_SETTINGS = {
  shopName: 'Tarun Kirna Store',
  shopAddress: 'New market railways station road',
  shopPhone: '+91 8252490197',
  shopWhatsApp: '918252490197',
  deliveryCharge: 30,
  minimumOrderAmount: 100,
  pickupEnabled: true,
  deliveryEnabled: true,
  paymentOptions: {
    cashOnPickup: true,
    cashOnDelivery: true,
    razorpayEnabled: false,
  },
  storeHours: '8:00 AM - 9:30 PM (All Days)',
  deliveryAreaInfo:
    'Home delivery available near New market railways station road.',
  pickupInstructions:
    'Please show your Order ID at the pickup counter once you receive the Packed notification.',
};

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const refreshSettings = async () => {
    try {
      const data = await publicApi.getSettings();
      if (data?.settings) {
        setSettings(data.settings);
      }
    } catch {
      // keep defaults if backend is starting up
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshSettings();
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, loading, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
};
