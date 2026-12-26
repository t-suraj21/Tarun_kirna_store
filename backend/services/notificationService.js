import Notification from '../models/Notification.js';
import Settings from '../models/Settings.js';
import {
  sendWhatsAppTextMessage,
  getShopkeeperNumber,
  isWhatsAppConfigured,
} from './whatsappService.js';
import { formatWhatsAppPhone } from '../utils/phoneUtils.js';
import { logger } from '../utils/logger.js';

const formatProductLines = (products) =>
  products
    .map(
      (p, idx) =>
        `${idx + 1}. ${p.productName} - ${p.requestedQuantity} ${p.requestedUnit}`
    )
    .join('\n');

const dispatchAndLog = async ({ orderId, recipient, notificationType, message }) => {
  if (!recipient) {
    return Notification.create({
      orderId,
      recipient: 'N/A',
      notificationType,
      message,
      status: 'unavailable',
      errorMessage: 'Recipient phone number not configured',
    });
  }

  const result = await sendWhatsAppTextMessage({ to: recipient, body: message });

  const logEntry = await Notification.create({
    orderId,
    recipient: formatWhatsAppPhone(recipient) || recipient,
    notificationType,
    message,
    status: result.status,
    providerMessageId: result.providerMessageId,
    errorMessage: result.errorMessage,
    sentAt: result.success ? new Date() : null,
  });

  if (!result.success) {
    logger.warn('Notification not delivered', {
      orderId,
      notificationType,
      status: result.status,
      error: result.errorMessage,
    });
  }

  return logEntry;
};

export const notifyShopkeeperNewOrder = async (order) => {
  const settings = await Settings.findOne();
  const shopkeeperPhone = getShopkeeperNumber() || settings?.shopWhatsApp || '';

  const message = [
    'NEW GROCERY ORDER RECEIVED!',
    '',
    `Order ID: #${order.orderId}`,
    `Customer: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Address: ${order.customerAddress}, ${order.city} - ${order.pincode}`,
    '',
    'Products:',
    formatProductLines(order.products),
    '',
    `Fulfillment: ${order.fulfillmentType}`,
    '',
    'Please check the admin dashboard to manage this order.',
  ].join('\n');

  return dispatchAndLog({
    orderId: order.orderId,
    recipient: shopkeeperPhone,
    notificationType: 'new_order_shopkeeper',
    message,
  });
};

export const notifyCustomerOrderPacked = async (order) => {
  // Prevent duplicate "order_packed" notification if already sent
  const existingSent = await Notification.findOne({
    orderId: order.orderId,
    notificationType: 'order_packed',
    status: 'sent',
  });
  if (existingSent) {
    return existingSent;
  }

  if (!order.whatsappConsent) {
    return Notification.create({
      orderId: order.orderId,
      recipient: order.customerPhone,
      notificationType: 'order_packed',
      message: 'Skipped: customer did not grant WhatsApp consent.',
      status: 'unavailable',
      errorMessage: 'Customer WhatsApp consent is disabled',
    });
  }

  const fulfillmentNote =
    order.fulfillmentType === 'Store Pickup'
      ? 'For Store Pickup:\nYou can now visit our store and collect your order.'
      : 'For Home Delivery:\nYour order is ready for delivery.';

  const amountLine =
    order.totalAmount > 0
      ? `\nTotal Payable: ₹${order.totalAmount.toFixed(2)}`
      : '';

  const message = [
    'YOUR GROCERY ORDER IS PACKED!',
    '',
    `Hello ${order.customerName},`,
    '',
    `Your order #${order.orderId} has been successfully packed.${amountLine}`,
    '',
    fulfillmentNote,
    '',
    'Thank you for shopping with us!',
  ].join('\n');

  return dispatchAndLog({
    orderId: order.orderId,
    recipient: order.customerPhone,
    notificationType: 'order_packed',
    message,
  });
};

export const notifyCustomerStatusUpdate = async (order, newStatus) => {
  const typeMap = {
    Accepted: 'order_accepted',
    'Out for Delivery': 'out_for_delivery',
    Completed: 'order_completed',
    Cancelled: 'order_cancelled',
  };

  const notificationType = typeMap[newStatus];
  if (!notificationType) return null;

  if (!order.whatsappConsent) {
    return Notification.create({
      orderId: order.orderId,
      recipient: order.customerPhone,
      notificationType,
      message: 'Skipped: customer did not grant WhatsApp consent.',
      status: 'unavailable',
      errorMessage: 'Customer WhatsApp consent is disabled',
    });
  }

  let message = '';
  if (newStatus === 'Accepted') {
    message = `Hello ${order.customerName},\n\nYour grocery order #${order.orderId} has been ACCEPTED by Tarun Kirana Store. We will begin packing your items shortly.`;
  } else if (newStatus === 'Out for Delivery') {
    message = `Hello ${order.customerName},\n\nYour grocery order #${order.orderId} is OUT FOR DELIVERY! Total payable: ₹${(order.totalAmount || 0).toFixed(2)}.`;
  } else if (newStatus === 'Completed') {
    message = `Hello ${order.customerName},\n\nYour grocery order #${order.orderId} is COMPLETED. Thank you for shopping with Tarun Kirana Store!`;
  } else if (newStatus === 'Cancelled') {
    const reason = order.cancellationReason
      ? `\nReason: ${order.cancellationReason}`
      : '';
    message = `Hello ${order.customerName},\n\nWe are sorry to inform you that your order #${order.orderId} has been CANCELLED.${reason}\n\nPlease contact the store for any questions.`;
  }

  return dispatchAndLog({
    orderId: order.orderId,
    recipient: order.customerPhone,
    notificationType,
    message,
  });
};

export const retryOrderNotifications = async (orderId, notificationId = null) => {
  const query = notificationId
    ? { _id: notificationId, orderId }
    : { orderId, status: { $in: ['failed', 'pending', 'unavailable'] } };

  const notifications = await Notification.find(query).sort({ createdAt: -1 });
  const results = [];

  for (const notif of notifications) {
    if (!isWhatsAppConfigured()) {
      notif.status = 'unavailable';
      notif.errorMessage = 'WhatsApp Business Cloud API credentials are not configured';
      await notif.save();
      results.push(notif);
      continue;
    }

    const res = await sendWhatsAppTextMessage({
      to: notif.recipient,
      body: notif.message,
    });

    notif.retryCount += 1;
    notif.status = res.status;
    notif.providerMessageId = res.providerMessageId;
    notif.errorMessage = res.errorMessage;
    if (res.success) {
      notif.sentAt = new Date();
    }
    await notif.save();
    results.push(notif);
  }

  return results;
};
