import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import { ApiError } from '../utils/ApiError.js';

export const protect = async (req, res, next) => {
  try {
    let token = '';
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies?.admin_token) {
      token = req.cookies.admin_token;
    }

    if (!token) {
      return next(new ApiError(401, 'Not authorized. Please log in.'));
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'tarun_kirana_fallback_secret'
    );

    const admin = await Admin.findById(decoded.id).select('-password');
    if (!admin) {
      return next(new ApiError(401, 'Admin account no longer exists.'));
    }

    req.admin = admin;
    next();
  } catch (error) {
    return next(new ApiError(401, 'Invalid or expired authentication token.'));
  }
};

export const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.admin || !roles.includes(req.admin.role)) {
    return next(
      new ApiError(403, 'Forbidden: insufficient permissions for this action.')
    );
  }
  next();
};
