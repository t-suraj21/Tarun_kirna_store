import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import Settings from '../models/Settings.js';

dotenv.config();

const seedSettings = async () => {
  await connectDB();
  const existing = await Settings.findOne();
  if (existing) {
    console.log('Store settings already initialized.');
    process.exit(0);
  }

  await Settings.create({
    shopName: 'Tarun Kirna Store',
    shopAddress: 'New market railways station road',
    shopPhone: '+91 8252490197',
    shopWhatsApp: process.env.SHOPKEEPER_WHATSAPP_NUMBER || '918252490197',
    deliveryCharge: 30,
    minimumOrderAmount: 100,
    pickupEnabled: true,
    deliveryEnabled: true,
    paymentOptions: {
      cashOnPickup: true,
      cashOnDelivery: true,
      razorpayEnabled: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    },
  });

  console.log('Default store settings seeded successfully.');
  process.exit(0);
};

seedSettings().catch((err) => {
  console.error('Failed to seed settings:', err);
  process.exit(1);
});
