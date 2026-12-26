import { ApiError } from '../utils/ApiError.js';

const sanitizeValue = (val) => {
  if (typeof val === 'string') {
    return val.replace(/[<>]/g, '').trim();
  }
  if (Array.isArray(val)) {
    return val.map(sanitizeValue);
  }
  if (val && typeof val === 'object') {
    const cleaned = {};
    for (const [k, v] of Object.entries(val)) {
      if (k.startsWith('$') || k.includes('.')) continue; // Prevent NoSQL operator injection
      cleaned[k] = sanitizeValue(v);
    }
    return cleaned;
  }
  return val;
};

export const validate = (schema, property = 'body') => (req, res, next) => {
  const sanitized = sanitizeValue(req[property]);
  const { error, value } = schema.validate(sanitized, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const details = error.details.map((d) => d.message.replace(/"/g, ''));
    return next(new ApiError(400, details[0] || 'Validation failed', details));
  }

  req[property] = value;
  next();
};
