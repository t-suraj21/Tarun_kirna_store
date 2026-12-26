import axios from 'axios';
import crypto from 'crypto';
import { formatWhatsAppPhone } from '../utils/phoneUtils.js';
import { logger } from '../utils/logger.js';

const GRAPH_API_VERSION = 'v21.0';

export const isWhatsAppConfigured = () =>
  Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN &&
      process.env.WHATSAPP_PHONE_NUMBER_ID
  );

export const getShopkeeperNumber = () =>
  formatWhatsAppPhone(process.env.SHOPKEEPER_WHATSAPP_NUMBER || '');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isTransientError = (error) => {
  if (!error.response) return true; // network timeout / ECONNRESET
  const status = error.response.status;
  return status === 429 || status >= 500;
};

/**
 * Sends a WhatsApp text message via Meta WhatsApp Business Cloud API
 * with retry handling for transient failures.
 * Never fakes success when credentials are missing or API fails.
 */
export const sendWhatsAppTextMessage = async ({ to, body, maxRetries = 2 }) => {
  if (!isWhatsAppConfigured()) {
    return {
      success: false,
      status: 'unavailable',
      providerMessageId: '',
      errorMessage: 'WhatsApp Business Cloud API credentials are not configured',
    };
  }

  const formattedPhone = formatWhatsAppPhone(to);
  if (!formattedPhone || formattedPhone.length < 10) {
    return {
      success: false,
      status: 'failed',
      providerMessageId: '',
      errorMessage: `Invalid WhatsApp phone number: ${to}`,
    };
  }

  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: formattedPhone,
    type: 'text',
    text: {
      preview_url: false,
      body,
    },
  };

  let lastError = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await axios.post(url, payload, {
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      });

      const messageId = response.data?.messages?.[0]?.id || '';
      return {
        success: true,
        status: 'sent',
        providerMessageId: messageId,
        errorMessage: '',
      };
    } catch (error) {
      lastError = error;
      const apiMsg =
        error.response?.data?.error?.message || error.message || 'Unknown WhatsApp API error';
      logger.warn('WhatsApp API attempt failed', {
        attempt: attempt + 1,
        to: formattedPhone,
        error: apiMsg,
      });

      if (attempt < maxRetries && isTransientError(error)) {
        await sleep(500 * Math.pow(2, attempt));
        continue;
      }
      break;
    }
  }

  const finalError =
    lastError?.response?.data?.error?.message ||
    lastError?.message ||
    'WhatsApp message delivery failed';

  return {
    success: false,
    status: 'failed',
    providerMessageId: '',
    errorMessage: finalError,
  };
};

/**
 * Verifies Meta WhatsApp Webhook X-Hub-Signature-256 header
 */
export const verifyWhatsAppWebhookSignature = (rawBody, signatureHeader) => {
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  if (!appSecret || !signatureHeader || !rawBody) {
    return false;
  }
  const expectedSig =
    'sha256=' +
    crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');

  const sigBuffer = Buffer.from(signatureHeader);
  const expectedBuffer = Buffer.from(expectedSig);
  if (sigBuffer.length !== expectedBuffer.length) {
    return false;
  }
  return crypto.timingSafeEqual(sigBuffer, expectedBuffer);
};
