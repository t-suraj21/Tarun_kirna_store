import Order from '../models/Order.js';
import { ApiError } from '../utils/ApiError.js';
import { normalizePhone } from '../utils/phoneUtils.js';
import {
  createRazorpayOrder,
  isRazorpayConfigured,
  verifyRazorpaySignature,
} from '../services/paymentService.js';

export const createPaymentOrder = async (req, res, next) => {
  try {
    if (!isRazorpayConfigured()) {
      return next(
        new ApiError(
          503,
          'Online payment via Razorpay is not configured. Please use Cash on Pickup/Delivery.'
        )
      );
    }

    const { orderId, phone } = req.body;
    const cleanOrderId = String(orderId).trim().replace(/^#/, '').toUpperCase();
    const order = await Order.findOne({
      orderId: cleanOrderId,
      customerPhone: normalizePhone(phone),
    });

    if (!order) {
      return next(new ApiError(404, 'Order not found'));
    }

    if (order.paymentStatus === 'Paid') {
      return next(new ApiError(400, 'This order has already been paid.'));
    }

    // Never trust frontend amount — always use backend DB totalAmount
    if (!order.totalAmount || order.totalAmount <= 0) {
      return next(
        new ApiError(
          400,
          'Final bill amount has not been set by the shopkeeper yet.'
        )
      );
    }

    const rzpOrder = await createRazorpayOrder({
      amountInRupees: order.totalAmount,
      receiptOrderId: order.orderId,
    });

    order.razorpayOrderId = rzpOrder.id;
    await order.save();

    res.status(200).json({
      success: true,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      orderId: order.orderId,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const {
      orderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    const cleanOrderId = String(orderId).trim().replace(/^#/, '').toUpperCase();
    const order = await Order.findOne({ orderId: cleanOrderId });

    if (!order) {
      return next(new ApiError(404, 'Order not found'));
    }

    const isValid = verifyRazorpaySignature({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!isValid) {
      order.paymentStatus = 'Failed';
      await order.save();
      return next(new ApiError(400, 'Payment signature verification failed'));
    }

    order.paymentMethod = 'Online (Razorpay)';
    order.paymentStatus = 'Paid';
    order.transactionId = razorpay_payment_id;
    order.razorpayOrderId = razorpay_order_id;
    await order.save();

    res.status(200).json({
      success: true,
      message: 'Payment verified and recorded successfully',
      order: {
        orderId: order.orderId,
        paymentStatus: order.paymentStatus,
        transactionId: order.transactionId,
        totalAmount: order.totalAmount,
      },
    });
  } catch (error) {
    next(error);
  }
};
