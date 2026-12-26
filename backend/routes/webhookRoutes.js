import express from 'express';
import {
  verifyWhatsAppWebhook,
  handleWhatsAppWebhook,
} from '../controllers/notificationController.js';

const router = express.Router();

router.get('/whatsapp', verifyWhatsAppWebhook);
router.post('/whatsapp', handleWhatsAppWebhook);

export default router;
