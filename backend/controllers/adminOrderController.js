import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import {
  notifyCustomerOrderPacked,
  notifyCustomerStatusUpdate,
} from '../services/notificationService.js';

const findOrderByIdOrCode = async (idOrCode) => {
  if (mongoose.Types.ObjectId.isValid(idOrCode)) {
    const byId = await Order.findById(idOrCode);
    if (byId) return byId;
  }
  const cleanCode = String(idOrCode).trim().replace(/^#/, '').toUpperCase();
  return Order.findOne({ orderId: cleanCode });
};

export const getDashboardStats = async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [
      totalOrders,
      newOrders,
      acceptedOrders,
      packingOrders,
      packedOrders,
      readyOrders,
      outForDeliveryOrders,
      completedOrders,
      cancelledOrders,
      todaysOrders,
      revenueAgg,
      recentOrders,
      dailyTrend,
      recentNotifications,
    ] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ orderStatus: 'New Order' }),
      Order.countDocuments({ orderStatus: 'Accepted' }),
      Order.countDocuments({ orderStatus: 'Packing' }),
      Order.countDocuments({ orderStatus: 'Packed' }),
      Order.countDocuments({ orderStatus: 'Ready for Pickup' }),
      Order.countDocuments({ orderStatus: 'Out for Delivery' }),
      Order.countDocuments({ orderStatus: 'Completed' }),
      Order.countDocuments({ orderStatus: 'Cancelled' }),
      Order.countDocuments({ createdAt: { $gte: startOfToday } }),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'Cancelled' } } },
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
      ]),
      Order.find().sort({ createdAt: -1 }).limit(8).lean(),
      Order.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            count: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Notification.find().sort({ createdAt: -1 }).limit(6).lean(),
    ]);

    const pendingOrders = newOrders + acceptedOrders;

    res.status(200).json({
      success: true,
      stats: {
        totalOrders,
        newOrders,
        pendingOrders,
        packingOrders,
        packedOrders: packedOrders + readyOrders + outForDeliveryOrders,
        completedOrders,
        cancelledOrders,
        todaysOrders,
        totalRevenue: revenueAgg[0]?.totalRevenue || 0,
      },
      statusBreakdown: [
        { status: 'New Order', count: newOrders },
        { status: 'Accepted', count: acceptedOrders },
        { status: 'Packing', count: packingOrders },
        { status: 'Packed', count: packedOrders },
        { status: 'Ready for Pickup', count: readyOrders },
        { status: 'Out for Delivery', count: outForDeliveryOrders },
        { status: 'Completed', count: completedOrders },
        { status: 'Cancelled', count: cancelledOrders },
      ],
      dailyTrend,
      recentOrders,
      recentNotifications,
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminOrders = async (req, res, next) => {
  try {
    const {
      search = '',
      status = '',
      fulfillmentType = '',
      startDate = '',
      endDate = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 15,
    } = req.query;

    const filter = {};

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { orderId: regex },
        { customerName: regex },
        { customerPhone: regex },
      ];
    }

    if (status) {
      filter.orderStatus = status;
    }

    if (fulfillmentType) {
      filter.fulfillmentType = fulfillmentType;
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        filter.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const allowedSortFields = ['createdAt', 'totalAmount', 'orderStatus', 'orderId'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const sortDir = sortOrder === 'asc' ? 1 : -1;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ [sortField]: sortDir })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      orders,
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

export const getAdminOrderById = async (req, res, next) => {
  try {
    const order = await findOrderByIdOrCode(req.params.id);
    if (!order) {
      return next(new ApiError(404, 'Order not found'));
    }

    const notifications = await Notification.find({ orderId: order.orderId })
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      order,
      notifications,
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const { orderStatus, cancellationReason, note } = req.body;
    const order = await findOrderByIdOrCode(req.params.id);

    if (!order) {
      return next(new ApiError(404, 'Order not found'));
    }

    const previousStatus = order.orderStatus;
    order.orderStatus = orderStatus;

    if (orderStatus === 'Cancelled' && cancellationReason) {
      order.cancellationReason = cancellationReason;
    }

    let notificationResult = null;

    if (orderStatus === 'Packed') {
      if (!order.packedAt) {
        order.packedAt = new Date();
      }
      order.statusHistory.push({
        status: orderStatus,
        timestamp: new Date(),
        note: note || 'All available products packed',
        updatedBy: req.admin?.name || 'Admin',
      });
      await order.save();

      // Trigger WhatsApp notification (duplicate-safe inside notificationService)
      notificationResult = await notifyCustomerOrderPacked(order);
    } else {
      if (orderStatus === 'Completed' && !order.completedAt) {
        order.completedAt = new Date();
      }
      order.statusHistory.push({
        status: orderStatus,
        timestamp: new Date(),
        note:
          note ||
          (orderStatus === 'Cancelled' && cancellationReason
            ? `Cancelled: ${cancellationReason}`
            : `Status changed from ${previousStatus} to ${orderStatus}`),
        updatedBy: req.admin?.name || 'Admin',
      });
      await order.save();

      if (previousStatus !== orderStatus) {
        notificationResult = await notifyCustomerStatusUpdate(order, orderStatus);
      }
    }

    res.status(200).json({
      success: true,
      message: `Order status updated to ${orderStatus}`,
      order,
      notification: notificationResult,
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrderProducts = async (req, res, next) => {
  try {
    const { products, internalNotes } = req.body;
    const order = await findOrderByIdOrCode(req.params.id);

    if (!order) {
      return next(new ApiError(404, 'Order not found'));
    }

    let productTotal = 0;

    const updatedProducts = products.map((item) => {
      const availQty =
        item.availabilityStatus === 'Unavailable'
          ? 0
          : item.availableQuantity !== null && item.availableQuantity !== undefined
          ? Number(item.availableQuantity)
          : Number(item.requestedQuantity);

      const unitPrice = Number(item.actualPrice || 0);
      const lineSubtotal =
        item.availabilityStatus === 'Unavailable'
          ? 0
          : Math.round(unitPrice * availQty * 100) / 100;

      productTotal += lineSubtotal;

      return {
        ...(item._id ? { _id: item._id } : {}),
        productName: item.productName,
        requestedQuantity: Number(item.requestedQuantity),
        requestedUnit: item.requestedUnit,
        availableQuantity: availQty,
        actualPrice: unitPrice,
        subtotal: lineSubtotal,
        availabilityStatus: item.availabilityStatus,
        substitutionDetails: item.substitutionDetails || {
          substitutedWith: '',
          approvedByCustomer: false,
          notes: '',
        },
      };
    });

    order.products = updatedProducts;
    order.subtotal = Math.round(productTotal * 100) / 100;
    order.totalAmount =
      Math.round((order.subtotal + Number(order.deliveryCharge || 0)) * 100) / 100;

    if (internalNotes !== undefined) {
      order.internalNotes = internalNotes;
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: 'Products and pricing updated successfully',
      order,
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrderPricing = async (req, res, next) => {
  try {
    const {
      deliveryCharge,
      paymentStatus,
      paymentMethod,
      transactionId,
      internalNotes,
    } = req.body;
    const order = await findOrderByIdOrCode(req.params.id);

    if (!order) {
      return next(new ApiError(404, 'Order not found'));
    }

    if (deliveryCharge !== undefined) {
      order.deliveryCharge =
        order.fulfillmentType === 'Store Pickup' ? 0 : Number(deliveryCharge);
    }

    order.totalAmount =
      Math.round((Number(order.subtotal || 0) + Number(order.deliveryCharge || 0)) * 100) /
      100;

    if (paymentStatus !== undefined) order.paymentStatus = paymentStatus;
    if (paymentMethod !== undefined) order.paymentMethod = paymentMethod;
    if (transactionId !== undefined) order.transactionId = transactionId;
    if (internalNotes !== undefined) order.internalNotes = internalNotes;

    await order.save();

    res.status(200).json({
      success: true,
      message: 'Order pricing and payment details updated',
      order,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteOrder = async (req, res, next) => {
  try {
    const order = await findOrderByIdOrCode(req.params.id);
    if (!order) {
      return next(new ApiError(404, 'Order not found'));
    }

    if (!['Cancelled', 'New Order'].includes(order.orderStatus)) {
      return next(
        new ApiError(
          400,
          'Only Cancelled or New Orders can be deleted. Cancel the order first.'
        )
      );
    }

    await Notification.deleteMany({ orderId: order.orderId });
    await order.deleteOne();

    res.status(200).json({
      success: true,
      message: `Order ${order.orderId} deleted successfully`,
    });
  } catch (error) {
    next(error);
  }
};
