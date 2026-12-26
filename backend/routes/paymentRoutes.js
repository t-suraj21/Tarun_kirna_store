import express from 'express';
import {
  createPaymentOrder,
  verifyPayment,
} from '../controllers/paymentController.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createPaymentOrderSchema,
  verifyPaymentSchema,
} from '../validators/paymentValidator.js';

const router = express.Router();

router.post('/create-order', validate(createPaymentOrderSchema), createPaymentOrder);
router.post('/verify', validate(verifyPaymentSchema), verifyPayment);

export default router;
