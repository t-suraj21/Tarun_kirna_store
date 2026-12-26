import Settings from '../models/Settings.js';
import { isRazorpayConfigured } from '../services/paymentService.js';
import { isWhatsAppConfigured } from '../services/whatsappService.js';

const getOrCreateSettings = async () => {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = await Settings.create({});
  }
  return settings;
};

export const getPublicSettings = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    res.status(200).json({
      success: true,
      settings: {
        shopName: settings.shopName,
        shopAddress: settings.shopAddress,
        shopPhone: settings.shopPhone,
        shopWhatsApp: settings.shopWhatsApp,
        deliveryCharge: settings.deliveryCharge,
        minimumOrderAmount: settings.minimumOrderAmount,
        pickupEnabled: settings.pickupEnabled,
        deliveryEnabled: settings.deliveryEnabled,
        paymentOptions: {
          cashOnPickup: settings.paymentOptions?.cashOnPickup ?? true,
          cashOnDelivery: settings.paymentOptions?.cashOnDelivery ?? true,
          razorpayEnabled:
            (settings.paymentOptions?.razorpayEnabled ?? false) &&
            isRazorpayConfigured(),
        },
        storeHours: settings.storeHours,
        deliveryAreaInfo: settings.deliveryAreaInfo,
        pickupInstructions: settings.pickupInstructions,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminSettings = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    res.status(200).json({
      success: true,
      settings,
      integrations: {
        whatsappConfigured: isWhatsAppConfigured(),
        razorpayConfigured: isRazorpayConfigured(),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateAdminSettings = async (req, res, next) => {
  try {
    let settings = await getOrCreateSettings();
    const updates = req.body;

    Object.keys(updates).forEach((key) => {
      if (key === 'paymentOptions' && updates.paymentOptions) {
        settings.paymentOptions = {
          ...settings.paymentOptions.toObject(),
          ...updates.paymentOptions,
        };
      } else {
        settings[key] = updates[key];
      }
    });

    await settings.save();

    res.status(200).json({
      success: true,
      message: 'Store settings updated successfully',
      settings,
    });
  } catch (error) {
    next(error);
  }
};
