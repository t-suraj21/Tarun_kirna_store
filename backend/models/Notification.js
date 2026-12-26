import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      index: true,
    },
    recipient: {
      type: String,
      required: true,
      trim: true,
    },
    notificationType: {
      type: String,
      required: true,
      enum: [
        'new_order_shopkeeper',
        'order_accepted',
        'order_packed',
        'out_for_delivery',
        'order_completed',
        'order_cancelled',
      ],
      index: true,
    },
    message: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['sent', 'failed', 'pending', 'unavailable'],
      default: 'pending',
      index: true,
    },
    providerMessageId: {
      type: String,
      default: '',
    },
    errorMessage: {
      type: String,
      default: '',
    },
    retryCount: {
      type: Number,
      default: 0,
    },
    sentAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ orderId: 1, notificationType: 1 });
notificationSchema.index({ createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
