import express from 'express';
import {
  loginAdmin,
  logoutAdmin,
  getCurrentAdmin,
  getSetupStatus,
  registerInitialAdmin,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  loginSchema,
  registerAdminSchema,
} from '../validators/authValidator.js';

const router = express.Router();

router.get('/setup-status', getSetupStatus);
router.post(
  '/register',
  authLimiter,
  validate(registerAdminSchema),
  registerInitialAdmin
);
router.post('/login', authLimiter, validate(loginSchema), loginAdmin);
router.post('/logout', logoutAdmin);
router.get('/me', protect, getCurrentAdmin);

export default router;
