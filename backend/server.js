import dotenv from 'dotenv';
import app from './app.js';
import connectDB from './config/db.js';
import Settings from './models/Settings.js';
import Admin from './models/Admin.js';
import { logger } from './utils/logger.js';

dotenv.config();

const PORT = process.env.PORT || 5001;

const ensureDefaults = async () => {
  const settingsCount = await Settings.countDocuments();
  if (settingsCount === 0) {
    await Settings.create({
      shopWhatsApp: process.env.SHOPKEEPER_WHATSAPP_NUMBER || '919876543210',
    });
    logger.info('Default store settings initialized');
  }

  const adminCount = await Admin.countDocuments();
  if (adminCount === 0 && process.env.INITIAL_ADMIN_EMAIL && process.env.INITIAL_ADMIN_PASSWORD) {
    await Admin.create({
      name: process.env.INITIAL_ADMIN_NAME || 'Tarun Admin',
      email: process.env.INITIAL_ADMIN_EMAIL,
      password: process.env.INITIAL_ADMIN_PASSWORD,
      role: 'admin',
    });
    logger.info('Initial admin seeded from environment variables', {
      email: process.env.INITIAL_ADMIN_EMAIL,
    });
  }
};

const startServer = async () => {
  await connectDB();
  await ensureDefaults();

  app.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`, {
      env: process.env.NODE_ENV || 'development',
    });
  });
};

startServer().catch((err) => {
  logger.error('Failed to start server', { error: err.message });
  process.exit(1);
});
