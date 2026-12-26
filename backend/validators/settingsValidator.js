import Joi from 'joi';

export const updateSettingsSchema = Joi.object({
  shopName: Joi.string().min(2).max(120).optional(),
  shopAddress: Joi.string().min(5).max(300).optional(),
  shopPhone: Joi.string().min(6).max(25).optional(),
  shopWhatsApp: Joi.string().min(10).max(20).optional(),
  deliveryCharge: Joi.number().min(0).max(5000).optional(),
  minimumOrderAmount: Joi.number().min(0).max(50000).optional(),
  pickupEnabled: Joi.boolean().optional(),
  deliveryEnabled: Joi.boolean().optional(),
  paymentOptions: Joi.object({
    cashOnPickup: Joi.boolean().optional(),
    cashOnDelivery: Joi.boolean().optional(),
    razorpayEnabled: Joi.boolean().optional(),
  }).optional(),
  storeHours: Joi.string().max(120).optional(),
  deliveryAreaInfo: Joi.string().max(400).optional(),
  pickupInstructions: Joi.string().max(400).optional(),
});
