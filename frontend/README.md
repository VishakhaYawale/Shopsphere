# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.


# ShopSphere — Full Stack E-Commerce Platform

## Overview

ShopSphere is a full-stack e-commerce web application inspired by modern online shopping platforms such as Flipkart. Users can browse products without authentication and must log in to use shopping features such as wishlist, cart, checkout, and payments.

The application supports product discovery across multiple categories, product search, filters, cart management, saved products, delivery address selection, order creation, discounts, delivery fees, and secure online payments.

## Technology Stack

### Frontend
- React.js
- Vite
- React Router
- Axios
- Bootstrap
- React Icons

### Backend
- Python
- Django
- Django REST Framework
- JWT Authentication

### Database
- PostgreSQL

### Payment
- Razorpay

### External APIs
- DummyJSON Products API (initial catalog data)

## Features

### Product Browsing
- Browse products without logging in
- Multiple product categories and subcategories
- Product images, descriptions, specifications, ratings, and prices
- Product detail pages
- Search by product name
- Price range filters
- Sorting and category filters

### Authentication
- User registration and login
- JWT-based authentication
- Access and refresh token handling
- Unique email per account
- Protected endpoints
- Login required for cart, wishlist, checkout and purchasing

### Shopping Cart
- Add products
- Increase and decrease quantities
- Remove products
- Calculate item totals
- Calculate subtotal, discounts, delivery charges, and final amount

### Wishlist
- Add products to wishlist
- Remove products
- Prevent duplicate wishlist entries
- Move products to cart

### Delivery Addresses
- Save multiple delivery addresses
- Edit and delete addresses
- Select delivery address during checkout
- Set a default address
- Optional location assistance with browser permission

### Discounts and Delivery
- Product discounts
- Coupon discounts (planned)
- Delivery fee for discounted subtotal below ₹200
- Free delivery for subtotal of ₹200 or more
- Server-side price calculations

### Orders
- Create orders
- Order history
- Order item snapshots
- Order and payment status
- Delivery details stored per order

### Payments
- Razorpay integration
- Test mode checkout
- Server-side payment signature verification
- Payment status tracking
- Failed payment handling

## Project Structure

```text
shopsphere/
├── backend/
│   ├── config/
│   ├── accounts/
│   ├── products/
│   ├── categories/
│   ├── cart/
│   ├── wishlist/
│   ├── addresses/
│   ├── orders/
│   ├── payments/
│   ├── requirements.txt
│   └── manage.py
├── frontend/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── routes/
│       └── utils/
├── README.md
└── .gitignore
```

## Local Setup

### Prerequisites

- Python 3.12+
- Node.js LTS
- PostgreSQL
- Git

### Backend Setup

```bash
cd backend
python -m venv venv
```

Activate virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install packages:

```bash
pip install -r requirements.txt
```

Create the `.env` file using `.env.example` as a reference.

Run database migrations:

```bash
python manage.py migrate
```

Start backend:

```bash
python manage.py runserver
```

Backend URL:

http://127.0.0.1:8000/

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend URL:

http://localhost:5173/

## Environment Variables

Backend environment variables are configured in `.env`.

- `DEBUG` — Development mode
- `SECRET_KEY` — Django secret key
- `DB_NAME` — PostgreSQL database
- `DB_USER` — Database username
- `DB_PASSWORD` — Database password
- `DB_HOST` — Database host
- `DB_PORT` — Database port
- `FRONTEND_URL` — React application URL
- `RAZORPAY_KEY_ID` — Razorpay public key
- `RAZORPAY_KEY_SECRET` — Razorpay secret key

## Business Rules

- Visitors can browse products without authentication.
- Authentication is required for wishlist, cart, checkout and purchasing.
- Each email address can belong to only one account.
- Product prices are validated on the backend.
- Discounts are calculated server-side.
- Delivery fee is ₹40 when the discounted subtotal is below ₹200.
- Delivery is free when the discounted subtotal is ₹200 or above.
- Payment must be verified by the backend before an order is marked paid.

## API Overview

| Module | Base endpoint |
|---|---|
| Authentication | `/api/auth/` |
| Categories | `/api/categories/` |
| Products | `/api/products/` |
| Cart | `/api/cart/` |
| Wishlist | `/api/wishlist/` |
| Addresses | `/api/addresses/` |
| Orders | `/api/orders/` |
| Payments | `/api/payments/` |

## Development Status

The project is developed in phases:

1. Project setup and configuration
2. Homepage UI and product catalog
3. Categories and filters
4. Registration, login and JWT authentication
5. Product detail pages
6. Wishlist
7. Shopping cart
8. Address management
9. Checkout and price calculations
10. Razorpay payment integration
11. Order history and status
12. Testing, security and deployment

## Security

- Password hashing handled by Django
- JWT authentication
- Protected APIs
- Email uniqueness validation
- Backend price calculations
- Payment signature verification
- Environment variables for secrets
- CORS configuration
- Input validation
- Authentication and permission checks

## Future Improvements

- Admin product management
- Inventory management
- Coupon codes
- Product reviews
- Order tracking
- Email notifications
- Pagination
- Deployment
- Automated tests

## Developer

Built as a full-stack learning and portfolio project using React, Django REST Framework and PostgreSQL.
