import Order from '../models/Order.js';
import Customer from '../models/Customer.js';
import Settings from '../models/Settings.js';
import { ApiError } from '../utils/ApiError.js';
import { generateOrderId } from '../utils/orderIdGenerator.js';
import { normalizePhone } from '../utils/phoneUtils.js';
import { notifyShopkeeperNewOrder } from '../services/notificationService.js';

const getOrCreateSettings = async () => {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = await Settings.create({});
  }
  return settings;
};

const sanitizePublicOrder = (order) => ({
  orderId: order.orderId,
  customerName: order.customerName,
  customerPhone: order.customerPhone,
  customerAddress: order.customerAddress,
  city: order.city,
  pincode: order.pincode,
  landmark: order.landmark,
  instructions: order.instructions,
  products: order.products,
  fulfillmentType: order.fulfillmentType,
  deliveryCharge: order.deliveryCharge,
  subtotal: order.subtotal,
  totalAmount: order.totalAmount,
  paymentMethod: order.paymentMethod,
  paymentStatus: order.paymentStatus,
  transactionId: order.transactionId,
  orderStatus: order.orderStatus,
  cancellationReason: order.cancellationReason,
  whatsappConsent: order.whatsappConsent,
  statusHistory: order.statusHistory,
  createdAt: order.createdAt,
  packedAt: order.packedAt,
  completedAt: order.completedAt,
});

export const createOrder = async (req, res, next) => {
  try {
    const {
      customerName,
      customerPhone,
      customerAddress,
      city,
      pincode,
      landmark,
      instructions,
      products,
      fulfillmentType,
      paymentMethod,
      whatsappConsent,
      idempotencyKey,
    } = req.body;

    // Prevent duplicate submissions using idempotencyKey
    if (idempotencyKey) {
      const existingOrder = await Order.findOne({ idempotencyKey });
      if (existingOrder) {
        return res.status(200).json({
          success: true,
          duplicatePrevented: true,
          order: sanitizePublicOrder(existingOrder),
        });
      }
    }

    const settings = await getOrCreateSettings();

    if (fulfillmentType === 'Store Pickup' && !settings.pickupEnabled) {
      return next(
        new ApiError(400, 'Store Pickup is currently disabled by the store.')
      );
    }
    if (fulfillmentType === 'Home Delivery' && !settings.deliveryEnabled) {
      return next(
        new ApiError(400, 'Home Delivery is currently disabled by the store.')
      );
    }

    const normalizedPhone = normalizePhone(customerPhone);
    const deliveryCharge =
      fulfillmentType === 'Home Delivery' ? Number(settings.deliveryCharge || 0) : 0;

    const defaultPaymentMethod =
      fulfillmentType === 'Store Pickup' ? 'Cash on Pickup' : 'Cash on Delivery';

    const orderId = await generateOrderId();

    const formattedProducts = products.map((item) => ({
      productName: item.productName,
      requestedQuantity: Number(item.requestedQuantity),
      requestedUnit: item.requestedUnit,
      availableQuantity: Number(item.requestedQuantity),
      actualPrice: 0,
      subtotal: 0,
      availabilityStatus: 'Pending',
    }));

    const order = await Order.create({
      orderId,
      customerName,
      customerPhone: normalizedPhone,
      customerAddress,
      city,
      pincode,
      landmark: landmark || '',
      instructions: instructions || '',
      products: formattedProducts,
      fulfillmentType,
      deliveryCharge,
      subtotal: 0,
      totalAmount: deliveryCharge,
      paymentMethod: paymentMethod || defaultPaymentMethod,
      paymentStatus: 'Pending',
      orderStatus: 'New Order',
      whatsappConsent: whatsappConsent !== false,
      idempotencyKey: idempotencyKey || undefined,
      statusHistory: [
        {
          status: 'New Order',
          timestamp: new Date(),
          note: 'Order placed by customer',
          updatedBy: 'Customer',
        },
      ],
    });

    // Upsert customer record with address history
    await Customer.findOneAndUpdate(
      { phone: normalizedPhone },
      {
        $set: { name: customerName },
        $addToSet: {
          addresses: {
            address: customerAddress,
            city,
            pincode,
            landmark: landmark || '',
          },
        },
      },
      { upsert: true, new: true }
    );

    // Send WhatsApp notification to shopkeeper (logs unavailable/failed if unconfigured)
    const notificationLog = await notifyShopkeeperNewOrder(order);

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      order: sanitizePublicOrder(order),
      notificationStatus: notificationLog?.status || 'unavailable',
    });
  } catch (error) {
    next(error);
  }
};

export const trackOrder = async (req, res, next) => {
  try {
    const { orderId, phone } = req.query;

    if (!orderId || !phone) {
      return next(
        new ApiError(400, 'Both Order ID and registered Mobile Number are required.')
      );
    }

    const cleanOrderId = String(orderId).trim().replace(/^#/, '').toUpperCase();
    const normalizedPhone = normalizePhone(phone);

    const order = await Order.findOne({
      orderId: cleanOrderId,
      customerPhone: normalizedPhone,
    });

    if (!order) {
      return next(
        new ApiError(
          404,
          'No order found matching this Order ID and Mobile Number.'
        )
      );
    }

    const settings = await getOrCreateSettings();

    res.status(200).json({
      success: true,
      order: sanitizePublicOrder(order),
      storeInfo: {
        shopName: settings.shopName,
        shopAddress: settings.shopAddress,
        shopPhone: settings.shopPhone,
        pickupInstructions: settings.pickupInstructions,
        deliveryAreaInfo: settings.deliveryAreaInfo,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getOrderConfirmation = async (req, res, next) => {
  try {
    const cleanOrderId = String(req.params.orderId)
      .trim()
      .replace(/^#/, '')
      .toUpperCase();
    const { phone } = req.query;

    if (!phone) {
      return next(
        new ApiError(400, 'Mobile number verification is required to view order confirmation.')
      );
    }

    const order = await Order.findOne({
      orderId: cleanOrderId,
      customerPhone: normalizePhone(phone),
    });

    if (!order) {
      return next(new ApiError(404, 'Order confirmation not found.'));
    }

    const settings = await getOrCreateSettings();

    res.status(200).json({
      success: true,
      order: sanitizePublicOrder(order),
      storeInfo: {
        shopName: settings.shopName,
        shopAddress: settings.shopAddress,
        shopPhone: settings.shopPhone,
        pickupInstructions: settings.pickupInstructions,
        deliveryAreaInfo: settings.deliveryAreaInfo,
      },
    });
  } catch (error) {
    next(error);
  }
};
