import axios from 'axios';

const rawApiUrl = (
  import.meta.env.VITE_API_URL || 'https://tarun-kirna-store.onrender.com/api'
).replace(/\/+$/, '');

const API_BASE_URL = rawApiUrl.endsWith('/api')
  ? rawApiUrl
  : `${rawApiUrl}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname.startsWith('/admin')) {
      localStorage.removeItem('admin_token');
    }
    return Promise.reject(error);
  }
);

export const publicApi = {
  getSettings: () => api.get('/settings/public').then((r) => r.data),
  createOrder: (payload) => api.post('/orders', payload).then((r) => r.data),
  trackOrder: (orderId, phone) =>
    api
      .get('/orders/track', { params: { orderId, phone } })
      .then((r) => r.data),
  getConfirmation: (orderId, phone) =>
    api
      .get(`/orders/${encodeURIComponent(orderId)}/confirmation`, {
        params: { phone },
      })
      .then((r) => r.data),
  createPaymentOrder: (payload) =>
    api.post('/payments/create-order', payload).then((r) => r.data),
  verifyPayment: (payload) =>
    api.post('/payments/verify', payload).then((r) => r.data),
};

export const authApi = {
  setupStatus: () => api.get('/auth/setup-status').then((r) => r.data),
  registerInitialAdmin: (payload) =>
    api.post('/auth/register', payload).then((r) => r.data),
  login: (credentials) =>
    api.post('/auth/login', credentials).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard').then((r) => r.data),
  getAdmins: () => api.get('/admin/admins').then((r) => r.data),
  createAdmin: (payload) =>
    api.post('/admin/admins', payload).then((r) => r.data),
  deleteAdmin: (id) =>
    api.delete(`/admin/admins/${encodeURIComponent(id)}`).then((r) => r.data),
  getOrders: (params) =>
    api.get('/admin/orders', { params }).then((r) => r.data),
  getOrderById: (id) =>
    api.get(`/admin/orders/${encodeURIComponent(id)}`).then((r) => r.data),
  updateOrderStatus: (id, payload) =>
    api
      .patch(`/admin/orders/${encodeURIComponent(id)}/status`, payload)
      .then((r) => r.data),
  updateOrderProducts: (id, payload) =>
    api
      .patch(`/admin/orders/${encodeURIComponent(id)}/products`, payload)
      .then((r) => r.data),
  updateOrderPricing: (id, payload) =>
    api
      .patch(`/admin/orders/${encodeURIComponent(id)}/pricing`, payload)
      .then((r) => r.data),
  deleteOrder: (id) =>
    api.delete(`/admin/orders/${encodeURIComponent(id)}`).then((r) => r.data),
  getSettings: () => api.get('/admin/settings').then((r) => r.data),
  updateSettings: (payload) =>
    api.patch('/admin/settings', payload).then((r) => r.data),
  getNotifications: (params) =>
    api.get('/admin/notifications', { params }).then((r) => r.data),
  retryNotification: (orderId, notificationId) =>
    api
      .post(`/admin/notifications/${encodeURIComponent(orderId)}/retry`, {
        notificationId,
      })
      .then((r) => r.data),
};

export default api;
