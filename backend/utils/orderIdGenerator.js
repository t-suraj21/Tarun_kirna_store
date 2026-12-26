import Counter from '../models/Counter.js';

export const generateOrderId = async () => {
  await Counter.updateOne(
    { _id: 'orderId' },
    { $setOnInsert: { seq: 1000 } },
    { upsert: true }
  );

  const counter = await Counter.findByIdAndUpdate(
    'orderId',
    { $inc: { seq: 1 } },
    { new: true }
  );

  return `ORD${counter.seq}`;
};
