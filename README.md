# Tarun Kirana Store — Grocery Order & Management System

A full-stack, production-ready Grocery Order & Management Web Application built with the MERN stack (MongoDB, Express.js, React + Vite, Node.js, Tailwind CSS).

Customers can manually enter any grocery product without registration, choose **Store Pickup** or **Home Delivery**, and track their order status in real time. The shopkeeper manages incoming orders, item availability, pricing, packing, and payments from a secure JWT-protected Admin Dashboard, with automated **WhatsApp Business Cloud API** notifications and optional **Razorpay** online payments.

---

## Project Structure

```
Tarun_kirana_store/
├── backend/
│   ├── config/          # MongoDB & Cloudinary config
│   ├── controllers/     # Auth, Customer Orders, Admin Orders, Settings, Payments, Notifications
│   ├── middleware/      # JWT auth, role authorization, rate limiting, Joi validation, error handler
│   ├── models/          # Order, Customer, Admin, Notification, Settings, Counter
│   ├── routes/          # Express REST API routes
│   ├── scripts/         # seedAdmin.js, seedSettings.js
│   ├── services/        # whatsappService.js, notificationService.js, paymentService.js
│   ├── utils/           # ApiError, logger, orderIdGenerator, phoneUtils
│   ├── validators/      # Joi request schemas
│   ├── app.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/  # ConfirmDialog, ProtectedRoute, StatusBadge
│   │   ├── context/     # AuthContext, SettingsContext
│   │   ├── layouts/     # CustomerLayout, AdminLayout
│   │   ├── pages/       # Home, PlaceOrder, OrderConfirmation, TrackOrder, AdminLogin, admin/*
│   │   ├── services/    # Axios API client
│   │   ├── utils/       # Constants, currency/date formatters
│   │   └── App.jsx
│   └── package.json
├── .gitignore
└── README.md
```

---

## Local Setup

### 1. Prerequisites
- Node.js 18+
- MongoDB (local instance or MongoDB Atlas URI)

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your MongoDB URI, JWT secret, and optional integration keys:

```env
PORT=5001
MONGODB_URI=mongodb://127.0.0.1:27017/tarun_kirana_store
JWT_SECRET=your_strong_jwt_secret
CLIENT_URL=http://localhost:5173

# Initial Admin Account
INITIAL_ADMIN_NAME=Tarun Admin
INITIAL_ADMIN_EMAIL=admin@tarunkirana.com
INITIAL_ADMIN_PASSWORD=Admin@12345

# WhatsApp Business Cloud API (Meta)
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_BUSINESS_ACCOUNT_ID=
SHOPKEEPER_WHATSAPP_NUMBER=
WHATSAPP_WEBHOOK_VERIFY_TOKEN=
WHATSAPP_APP_SECRET=

# Razorpay (Optional)
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
```

Seed the initial admin user and store settings:

```bash
npm run seed:admin
npm run seed:settings
```

Start the backend server:

```bash
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

- Customer Website: `http://localhost:5173`
- Admin Dashboard: `http://localhost:5173/admin/login`

---

## Key Features Implemented

### Customer-Facing Website
- **Homepage** (`/`): Store overview, How It Works, Store Pickup vs Home Delivery info, live delivery charge, and WhatsApp contact button.
- **Manual Grocery Order Form** (`/order`): No account required. Dynamic product rows with unlimited items, 9 supported units (`kg`, `g`, `L`, `ml`, `packet`, `piece`, `dozen`, `box`, `other`), address/pincode validation, fulfillment choice, idempotency protection against duplicate submissions.
- **Order Confirmation** (`/order-confirmation/:orderId`): Verified order summary and tracking link.
- **Order Tracking** (`/track`): Verified by Order ID + registered mobile number, visual 6-step progress tracker, itemized availability/pricing/substitution details, and optional Razorpay online payment.

### Shopkeeper / Admin Dashboard
- **Secure Auth** (`/admin/login`): JWT authentication + bcrypt password hashing (no public registration).
- **Dashboard Overview** (`/admin/dashboard`): 8 summary cards, status breakdown, 7-day order volume chart, recent orders, and recent WhatsApp activity.
- **Order Management** (`/admin/orders`): Search by Order ID, customer name, or phone; filter by status, fulfillment, date; sort & paginate.
- **Order Detail & Packing** (`/admin/orders/:id`): Update item availability, available quantities, unit prices, substitutions, delivery charges, payment status, internal notes, and workflow statuses (`New Order` → `Accepted` → `Packing` → `Packed` → `Ready for Pickup` / `Out for Delivery` → `Completed` / `Cancelled`). Clicking **Mark as Packed** records `packedAt` and sends a duplicate-safe WhatsApp notification.
- **WhatsApp Logs** (`/admin/notifications`): Audit log of all notifications (`sent`, `failed`, `pending`, `unavailable`) with one-click retry.
- **Store Settings** (`/admin/settings`): Configure store info, delivery charges, minimum order, pickup/delivery toggles, and payment options.

---

## Deployment

- **Database**: Create a cluster on MongoDB Atlas and set `MONGODB_URI`.
- **Backend (Render / VPS)**: Deploy `backend/`, set all `.env` variables, set `CLIENT_URL` to your Vercel URL, and run `npm start`.
- **Frontend (Vercel)**: Deploy `frontend/` with `VITE_API_URL=https://your-backend-domain/api` and build command `npm run build`.
