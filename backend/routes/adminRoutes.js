import express from 'express';
import {
  getDashboardStats,
  getAdminOrders,
  getAdminOrderById,
  updateOrderStatus,
  updateOrderProducts,
  updateOrderPricing,
  deleteOrder,
} from '../controllers/adminOrderController.js';
import {
  getAdminSettings,
  updateAdminSettings,
} from '../controllers/settingsController.js';
import {
  getNotifications,
  retryNotifications,
} from '../controllers/notificationController.js';
import {
  listAdmins,
  createAdmin,
  deleteAdmin,
} from '../controllers/authController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  updateStatusSchema,
  updateProductsSchema,
  updatePricingSchema,
} from '../validators/orderValidator.js';
import { updateSettingsSchema } from '../validators/settingsValidator.js';
import { createAdminSchema } from '../validators/authValidator.js';

const router = express.Router();

router.use(protect, authorizeRoles('admin', 'shopkeeper'));

router.get('/dashboard', getDashboardStats);

router.get('/orders', getAdminOrders);
router.get('/orders/:id', getAdminOrderById);
router.patch('/orders/:id/status', validate(updateStatusSchema), updateOrderStatus);
router.patch('/orders/:id/products', validate(updateProductsSchema), updateOrderProducts);
router.patch('/orders/:id/pricing', validate(updatePricingSchema), updateOrderPricing);
router.delete('/orders/:id', deleteOrder);

router.get('/settings', getAdminSettings);
router.patch('/settings', validate(updateSettingsSchema), updateAdminSettings);

router.get('/notifications', getNotifications);
router.post('/notifications/:orderId/retry', retryNotifications);

router.get('/admins', authorizeRoles('admin'), listAdmins);
router.post(
  '/admins',
  authorizeRoles('admin'),
  validate(createAdminSchema),
  createAdmin
);
router.delete('/admins/:id', authorizeRoles('admin'), deleteAdmin);

export default router;
