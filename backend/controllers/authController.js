import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import { ApiError } from '../utils/ApiError.js';

const signToken = (admin) =>
  jwt.sign(
    { id: admin._id, role: admin.role, email: admin.email },
    process.env.JWT_SECRET || 'tarun_kirana_fallback_secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

export const loginAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email: email.toLowerCase() }).select(
      '+password'
    );

    if (!admin || !(await admin.comparePassword(password))) {
      return next(new ApiError(401, 'Invalid email or password'));
    }

    const token = signToken(admin);

    res.cookie('admin_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      success: true,
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logoutAdmin = async (req, res) => {
  res.clearCookie('admin_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

export const getCurrentAdmin = async (req, res) => {
  res.status(200).json({
    success: true,
    admin: {
      id: req.admin._id,
      name: req.admin.name,
      email: req.admin.email,
      role: req.admin.role,
    },
  });
};

export const getSetupStatus = async (req, res, next) => {
  try {
    const count = await Admin.countDocuments();
    res.status(200).json({
      success: true,
      hasAdmin: count > 0,
    });
  } catch (error) {
    next(error);
  }
};

export const registerInitialAdmin = async (req, res, next) => {
  try {
    const existingCount = await Admin.countDocuments();
    if (existingCount > 0) {
      return next(
        new ApiError(
          403,
          'An admin account already exists. Please sign in to create additional accounts.'
        )
      );
    }

    const { name, email, password } = req.body;
    const admin = await Admin.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: 'admin',
    });

    const token = signToken(admin);

    res.cookie('admin_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      success: true,
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const listAdmins = async (req, res, next) => {
  try {
    const admins = await Admin.find()
      .select('name email role createdAt')
      .sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      admins: admins.map((a) => ({
        id: a._id,
        name: a.name,
        email: a.email,
        role: a.role,
        createdAt: a.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

export const createAdmin = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await Admin.findOne({ email: normalizedEmail });
    if (existing) {
      return next(
        new ApiError(409, 'An admin account with this email already exists.')
      );
    }

    const admin = await Admin.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: role || 'admin',
    });

    res.status(201).json({
      success: true,
      message: 'Admin account created successfully',
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        createdAt: admin.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.admin._id.toString() === id) {
      return next(
        new ApiError(400, 'You cannot delete your own active admin account.')
      );
    }

    const target = await Admin.findById(id);
    if (!target) {
      return next(new ApiError(404, 'Admin account not found.'));
    }

    if (target.role === 'admin') {
      const adminCount = await Admin.countDocuments({ role: 'admin' });
      if (adminCount <= 1) {
        return next(
          new ApiError(400, 'Cannot delete the last remaining admin account.')
        );
      }
    }

    await target.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Admin account deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
