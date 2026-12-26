import express from 'express';
import {
  loginAdmin,
  logoutAdmin,
  getCurrentAdmin,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validateMiddleware.js';
import { loginSchema } from '../validators/authValidator.js';

const router = express.Router();

router.post('/login', authLimiter, validate(loginSchema), loginAdmin);
router.post('/logout', logoutAdmin);
router.get('/me', protect, getCurrentAdmin);

export default router;
