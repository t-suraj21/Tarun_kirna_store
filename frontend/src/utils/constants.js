export const SUPPORTED_UNITS = [
  { value: 'kg', label: 'Kilogram (kg)' },
  { value: 'g', label: 'Gram (g)' },
  { value: 'L', label: 'Litre (L)' },
  { value: 'ml', label: 'Millilitre (ml)' },
  { value: 'packet', label: 'Packet' },
  { value: 'piece', label: 'Piece' },
  { value: 'dozen', label: 'Dozen' },
  { value: 'box', label: 'Box' },
  { value: 'other', label: 'Other' },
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

export const STATUS_COLORS = {
  'New Order': 'bg-blue-50 text-blue-700 border-blue-200',
  Accepted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Packing: 'bg-amber-50 text-amber-700 border-amber-200',
  Packed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Ready for Pickup': 'bg-teal-50 text-teal-700 border-teal-200',
  'Out for Delivery': 'bg-purple-50 text-purple-700 border-purple-200',
  Completed: 'bg-green-100 text-green-800 border-green-300',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export const PAYMENT_STATUS_COLORS = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Paid: 'bg-green-100 text-green-800 border-green-300',
  Failed: 'bg-red-50 text-red-700 border-red-200',
  Refunded: 'bg-slate-100 text-slate-700 border-slate-300',
};

export const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};
