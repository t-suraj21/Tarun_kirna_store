import mongoose from 'mongoose';

export const SUPPORTED_UNITS = [
  'kg',
  'g',
  'L',
  'ml',
  'packet',
  'piece',
  'dozen',
  'box',
  'other',
];

export const ORDER_STATUSES = [
  'New Order',
  'Accepted',
  'Packing',
  'Packed',
  'Ready for Pickup',
  'Out for Delivery',
  'Completed',
  'Cancelled',
];

export const FULFILLMENT_TYPES = ['Store Pickup', 'Home Delivery'];

export const PAYMENT_METHODS = [
  'Cash on Pickup',
  'Cash on Delivery',
  'Online (Razorpay)',
];

export const PAYMENT_STATUSES = ['Pending', 'Paid', 'Failed', 'Refunded'];

const orderProductSchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    requestedQuantity: {
      type: Number,
      required: [true, 'Requested quantity is required'],
      min: [0.01, 'Quantity must be greater than 0'],
    },
    requestedUnit: {
      type: String,
      required: true,
      enum: SUPPORTED_UNITS,
      default: 'kg',
    },
    availableQuantity: {
      type: Number,
      default: null,
      min: 0,
    },
    actualPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    subtotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    availabilityStatus: {
      type: String,
      enum: ['Pending', 'Available', 'Partial', 'Unavailable', 'Substituted'],
      default: 'Pending',
    },
    substitutionDetails: {
      substitutedWith: { type: String, trim: true, default: '' },
      approvedByCustomer: { type: Boolean, default: false },
      notes: { type: String, trim: true, default: '' },
    },
  },
  { _id: true }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ORDER_STATUSES,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    updatedBy: {
      type: String,
      trim: true,
      default: 'System',
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customerName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    customerPhone: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
      index: true,
    },
    customerAddress: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required'],
      trim: true,
    },
    landmark: {
      type: String,
      trim: true,
      default: '',
    },
    instructions: {
      type: String,
      trim: true,
      default: '',
    },
    products: {
      type: [orderProductSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: 'At least one grocery product is required',
      },
    },
    fulfillmentType: {
      type: String,
      required: true,
      enum: FULFILLMENT_TYPES,
    },
    deliveryCharge: {
      type: Number,
      default: 0,
      min: 0,
    },
    subtotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'Cash on Delivery',
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'Pending',
    },
    transactionId: {
      type: String,
      trim: true,
      default: '',
    },
    razorpayOrderId: {
      type: String,
      trim: true,
      default: '',
    },
    orderStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'New Order',
      index: true,
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: '',
    },
    internalNotes: {
      type: String,
      trim: true,
      default: '',
    },
    whatsappConsent: {
      type: Boolean,
      default: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    idempotencyKey: {
      type: String,
      sparse: true,
      unique: true,
    },
    packedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ fulfillmentType: 1, orderStatus: 1 });
orderSchema.index({ customerName: 'text', orderId: 'text', customerPhone: 'text' });

const Order = mongoose.model('Order', orderSchema);

export default Order;
