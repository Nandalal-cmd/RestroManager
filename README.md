# 🍽️ RestroManager — Restaurant Management System

A full-stack web-based restaurant management system built with the **MERN stack** (MongoDB, Express.js, React, Node.js). Supports admin/waiter roles, menu management, table tracking, order workflow, and billing.

---

## Tech Stack

| Layer    | Technology                          |
| -------- | ----------------------------------- |
| Frontend | React 18 + Vite + Tailwind CSS 3    |
| Backend  | Node.js + Express.js                |
| Database | MongoDB + Mongoose ODM              |
| Auth     | JWT (jsonwebtoken + bcryptjs)       |

---

## Features

- **Role-based access** — Admin (full control) and Waiter (order management)
- **Menu Management** — CRUD operations with categories, images, search & filter
- **Table Management** — 12 tables with free/occupied status, toggle & seed
- **Order Workflow** — Create orders (table + items), advance status (Pending → Cooking → Completed)
- **Billing** — Itemised receipt generation with print support and payment recording
- **Dashboard** — Today's stats: orders count, tables occupied, revenue, status breakdown

---

## Project Structure

```
d:\food management system\
├── backend\
│   ├── config\db.js              # Mongoose connection helper
│   ├── middleware\auth.js         # JWT verification + admin guard
│   ├── models\
│   │   ├── User.js                # name, email, password, role
│   │   ├── MenuItem.js            # name, price, category, description
│   │   ├── Table.js               # number (1-12), status
│   │   └── Order.js               # table ref, items, status, total
│   ├── routes\
│   │   ├── auth.js                # /api/auth (register, login, me)
│   │   ├── menu.js                # /api/menu (CRUD)
│   │   ├── tables.js              # /api/tables (list, toggle, seed)
│   │   ├── orders.js              # /api/orders (create, list, status)
│   │   └── billing.js             # /api/billing (receipt, pay)
│   ├── package.json
│   ├── server.js                  # Express entry point
│   ├── .env                       # Environment variables
│   └── .env.example
│
├── frontend\
│   ├── src\
│   │   ├── components\
│   │   │   ├── Navbar.jsx         # Sidebar navigation
│   │   │   ├── ProtectedRoute.jsx # Auth guard wrapper
│   │   │   └── Receipt.jsx        # Printable receipt component
│   │   ├── context\
│   │   │   └── AuthContext.jsx     # Auth state (JWT, login, logout)
│   │   ├── pages\
│   │   │   ├── Login.jsx          # Sign in form
│   │   │   ├── Register.jsx       # Create account
│   │   │   ├── Dashboard.jsx      # Overview with stats & recent orders
│   │   │   ├── MenuManagement.jsx # Menu CRUD with grid & modal
│   │   │   ├── TableManagement.jsx# Table cards with status toggle
│   │   │   ├── OrderManagement.jsx# Order creation & status workflow
│   │   │   └── Billing.jsx        # Receipt generation & payment
│   │   ├── App.jsx                # Routes & layout
│   │   ├── main.jsx               # React entry point
│   │   └── index.css              # Tailwind + custom styles
│   ├── package.json
│   ├── vite.config.js             # Vite config with API proxy
│   ├── tailwind.config.js         # Custom theme (primary/dark colors)
│   └── postcss.config.js
│
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js v18+
- MongoDB running locally on port 27017 (or a remote URI)

### 1. Clone & Install

```bash
# Backend
cd "d:\food management system\backend"
npm install

# Frontend
cd "d:\food management system\frontend"
npm install
```

### 2. Environment Variables

Both `.env` files are pre-configured for local development:

**backend\.env**
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/restaurant_db
JWT_SECRET=restaurant_jwt_secret_2024
```

**frontend\.env**
```
VITE_API_URL=http://localhost:5000/api
```

### 3. Start the Application

```bash
# Terminal 1 — Backend
cd "d:\food management system\backend"
npm run dev       # or: npm start

# Terminal 2 — Frontend
cd "d:\food management system\frontend"
npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Health check: http://localhost:5000/

### 4. Initial Setup — Quick Start (Seed Data)

The fastest way to get started is to seed the database via API. With both servers running, open your browser console on the frontend (or use curl/Postman) and run:

```js
// 1. Seed default users (admin + waiter)
fetch('/api/auth/seed', { method: 'POST' }).then(r => r.json()).then(console.log)

// 2. Seed 12 tables
fetch('/api/tables/seed', { method: 'POST' }).then(r => r.json()).then(console.log)

// 3. Seed 14 sample menu items
fetch('/api/menu/seed', { method: 'POST' }).then(r => r.json()).then(console.log)
```

Then log in with one of the seeded accounts:

| Role   | Email                  | Password   |
| ------ | ---------------------- | ---------- |
| Admin  | admin@restaurant.com   | admin123   |
| Waiter | waiter@restaurant.com  | waiter123  |

### 5. Manual Setup (Alternative)

1. Navigate to **Register** (`/register`) and create an Admin account, then a Waiter account
2. Go to **Tables** (`/tables`) and click **Seed Tables** to create 12 tables
3. Go to **Menu** (`/menu`) and add menu items across categories
4. Start creating orders from **Orders** (`/orders`)

---

## API Endpoints

| Method | Endpoint                   | Auth   | Description                 |
| ------ | -------------------------- | ------ | --------------------------- |
| POST   | `/api/auth/register`       | —      | Create user                 |
| POST   | `/api/auth/login`          | —      | Login, returns JWT          |
| GET    | `/api/auth/me`             | JWT    | Get current user            |
| POST   | `/api/auth/seed`           | —      | Seed default users          |
| GET    | `/api/menu`                | JWT    | List menu items             |
| POST   | `/api/menu`                | Admin  | Add menu item               |
| POST   | `/api/menu/seed`           | —      | Seed 14 sample menu items   |
| PUT    | `/api/menu/:id`            | Admin  | Update menu item            |
| DELETE | `/api/menu/:id`            | Admin  | Delete menu item            |
| GET    | `/api/tables`              | JWT    | List all tables             |
| PUT    | `/api/tables/:id`          | JWT    | Toggle table status         |
| POST   | `/api/tables/seed`         | —      | Seed 12 tables              |
| POST   | `/api/orders`              | JWT    | Create order                |
| GET    | `/api/orders`              | JWT    | List orders (filterable)    |
| PUT    | `/api/orders/:id/status`   | JWT    | Update order status         |
| GET    | `/api/billing/:orderId`    | JWT    | Get itemised receipt        |
| PUT    | `/api/billing/:orderId/pay`| JWT    | Mark order as paid          |

---

## Scripts

### Backend

| Command     | Description          |
| ----------- | -------------------- |
| `npm start` | Start production     |
| `npm run dev` | Start with nodemon |

### Frontend

| Command        | Description            |
| -------------- | ---------------------- |
| `npm run dev`  | Start dev server       |
| `npm run build`| Build for production   |
| `npm run preview`| Preview production build |
