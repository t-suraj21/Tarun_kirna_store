import Joi from 'joi';
import {
  SUPPORTED_UNITS,
  FULFILLMENT_TYPES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from '../models/Order.js';

const productItemSchema = Joi.object({
  productName: Joi.string().min(1).max(120).required().messages({
    'string.empty': 'Product name is required',
  }),
  requestedQuantity: Joi.number().positive().max(10000).required().messages({
    'number.positive': 'Quantity must be greater than 0',
  }),
  requestedUnit: Joi.string()
    .valid(...SUPPORTED_UNITS)
    .required(),
});

export const createOrderSchema = Joi.object({
  customerName: Joi.string().min(2).max(100).required().messages({
    'string.min': 'Full name must be at least 2 characters',
  }),
  customerPhone: Joi.string()
    .pattern(/^(\+91[\s-]?)?[0]?[6-9]\d{9}$|^\d{10,15}$/)
    .required()
    .messages({
      'string.pattern.base': 'Please enter a valid 10-digit mobile number',
    }),
  customerAddress: Joi.string().min(5).max(300).required().messages({
    'string.min': 'Please enter your complete address',
  }),
  city: Joi.string().min(2).max(80).required(),
  pincode: Joi.string()
    .pattern(/^\d{6}$/)
    .required()
    .messages({
      'string.pattern.base': 'Pincode must be a 6-digit number',
    }),
  landmark: Joi.string().max(150).allow('').optional(),
  instructions: Joi.string().max(500).allow('').optional(),
  products: Joi.array().items(productItemSchema).min(1).required().messages({
    'array.min': 'Please add at least one grocery product',
  }),
  fulfillmentType: Joi.string()
    .valid(...FULFILLMENT_TYPES)
    .required(),
  paymentMethod: Joi.string()
    .valid(...PAYMENT_METHODS)
    .optional(),
  whatsappConsent: Joi.boolean().default(true),
  idempotencyKey: Joi.string().max(100).allow('').optional(),
});

export const updateStatusSchema = Joi.object({
  orderStatus: Joi.string()
    .valid(...ORDER_STATUSES)
    .required(),
  cancellationReason: Joi.string().max(300).allow('').optional(),
  note: Joi.string().max(300).allow('').optional(),
});

export const updateProductsSchema = Joi.object({
  products: Joi.array()
    .items(
      Joi.object({
        _id: Joi.string().optional(),
        productName: Joi.string().min(1).max(120).required(),
        requestedQuantity: Joi.number().positive().required(),
        requestedUnit: Joi.string()
          .valid(...SUPPORTED_UNITS)
          .required(),
        availableQuantity: Joi.number().min(0).allow(null).optional(),
        actualPrice: Joi.number().min(0).required(),
        availabilityStatus: Joi.string()
          .valid('Pending', 'Available', 'Partial', 'Unavailable', 'Substituted')
          .required(),
        substitutionDetails: Joi.object({
          substitutedWith: Joi.string().max(150).allow('').optional(),
          approvedByCustomer: Joi.boolean().optional(),
          notes: Joi.string().max(250).allow('').optional(),
        }).optional(),
      })
    )
    .min(1)
    .required(),
  internalNotes: Joi.string().max(1000).allow('').optional(),
});

export const updatePricingSchema = Joi.object({
  deliveryCharge: Joi.number().min(0).max(5000).optional(),
  paymentStatus: Joi.string()
    .valid(...PAYMENT_STATUSES)
    .optional(),
  paymentMethod: Joi.string()
    .valid(...PAYMENT_METHODS)
    .optional(),
  transactionId: Joi.string().max(120).allow('').optional(),
  internalNotes: Joi.string().max(1000).allow('').optional(),
});
