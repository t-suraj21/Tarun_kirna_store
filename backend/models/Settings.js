import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    shopName: {
      type: String,
      default: 'Tarun Kirna Store',
      trim: true,
    },
    shopAddress: {
      type: String,
      default: 'New market railways station road',
      trim: true,
    },
    shopPhone: {
      type: String,
      default: '+91 8252490197',
      trim: true,
    },
    shopWhatsApp: {
      type: String,
      default: '918252490197',
      trim: true,
    },
    deliveryCharge: {
      type: Number,
      default: 30,
      min: 0,
    },
    minimumOrderAmount: {
      type: Number,
      default: 100,
      min: 0,
    },
    pickupEnabled: {
      type: Boolean,
      default: true,
    },
    deliveryEnabled: {
      type: Boolean,
      default: true,
    },
    paymentOptions: {
      cashOnPickup: { type: Boolean, default: true },
      cashOnDelivery: { type: Boolean, default: true },
      razorpayEnabled: { type: Boolean, default: false },
    },
    storeHours: {
      type: String,
      default: '8:00 AM - 9:30 PM (All Days)',
      trim: true,
    },
    deliveryAreaInfo: {
      type: String,
      default: 'Home delivery available near New market railways station road. Same-day delivery for orders placed before 7:00 PM.',
      trim: true,
    },
    pickupInstructions: {
      type: String,
      default: 'Please show your Order ID at the pickup counter once you receive the "Ready for Pickup" / "Packed" notification.',
      trim: true,
    },
  },
  { timestamps: true }
);

const Settings = mongoose.model('Settings', settingsSchema);

export default Settings;
