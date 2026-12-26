import Notification from '../models/Notification.js';
import { retryOrderNotifications } from '../services/notificationService.js';
import { verifyWhatsAppWebhookSignature } from '../services/whatsappService.js';
import { logger } from '../utils/logger.js';

export const getNotifications = async (req, res, next) => {
  try {
    const { orderId = '', status = '', page = 1, limit = 25 } = req.query;
    const filter = {};
    if (orderId) filter.orderId = orderId.toUpperCase();
    if (status) filter.status = status;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));

    const [notifications, total] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Notification.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      notifications,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const retryNotifications = async (req, res, next) => {
  try {
    const orderId = String(req.params.orderId).trim().toUpperCase();
    const { notificationId } = req.body || {};

    const results = await retryOrderNotifications(orderId, notificationId);

    res.status(200).json({
      success: true,
      message: `Processed ${results.length} notification(s)`,
      notifications: results,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyWhatsAppWebhook = (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (
    mode === 'subscribe' &&
    token === process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN
  ) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
};

export const handleWhatsAppWebhook = (req, res) => {
  const signature = req.headers['x-hub-signature-256'];
  if (process.env.WHATSAPP_APP_SECRET) {
    const isValid = verifyWhatsAppWebhookSignature(req.rawBody, signature);
    if (!isValid) {
      logger.warn('Invalid WhatsApp webhook signature rejected');
      return res.sendStatus(403);
    }
  }

  logger.info('WhatsApp webhook event received', {
    object: req.body?.object,
  });

  res.sendStatus(200);
};
