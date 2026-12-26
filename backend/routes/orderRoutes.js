import express from 'express';
import {
  createOrder,
  trackOrder,
  getOrderConfirmation,
} from '../controllers/orderController.js';
import { orderCreateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createOrderSchema } from '../validators/orderValidator.js';

const router = express.Router();

router.post('/', orderCreateLimiter, validate(createOrderSchema), createOrder);
router.get('/track', trackOrder);
router.get('/:orderId/confirmation', getOrderConfirmation);

export default router;
