# ⚡ ElectroStock — Multi-Branch Electronic Goods Inventory Management System

**FYP Project | COMSATS University Islamabad, Wah Campus | Session 2022–2026**

**Team:** Muhammad Umair Naseer (FA22-BSE-036) · Arsalan Ali (FA22-BSE-039)  
**Supervisor:** Ma'am Beenish Noor

---

## 📋 Project Overview

ElectroStock is a full-stack intelligent web application that centralises and automates inventory and sales operations for multi-branch electronics retail businesses.

### Key Features

| Module | Description |
|--------|-------------|
| 🛒 **POS (Point of Sale)** | Process sales, generate receipts, handle returns |
| 📦 **Inventory Management** | Real-time stock tracking, low-stock alerts, branch-specific view |
| 🏷️ **Product Catalog** | Add/edit/delete products, categories, pricing |
| 🔄 **Stock Transfers** | Request and approve inter-branch transfers |
| 📃 **Purchase Orders** | Create/track supplier orders with AI suggestions |
| 🏪 **Branch Management** | Centralised multi-branch administration |
| 👥 **User Management** | Role-based access (Owner / Branch Manager / Sales Staff) |
| 🤖 **AI Business Intelligence** | Demand forecasting, cross-sell suggestions, feedback analysis |
| 📈 **Reports & Analytics** | Sales reports, inventory reports, branch comparison |
| 🔔 **Notifications** | Automated low-stock, order, and transfer alerts |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router, Zustand, Tailwind CSS, Vite |
| Backend | Laravel 10, Laravel Sanctum (JWT tokens) |
| Database | MySQL 8.0 |
| AI Engine | Python 3.10+, Flask, scikit-learn, pandas, VADER |
| Server | Apache / Nginx + PHP 8.1+ |

---

## 🚀 Installation & Setup

### Prerequisites

- PHP 8.1+
- Composer
- Node.js 18+ & npm
- MySQL 8.0
- Python 3.10+ (for AI Engine)

---

### Step 1 — Clone & Install PHP Dependencies

```bash
cd electrostock
composer install
```

### Step 2 — Environment Configuration

```bash
cp .env.example .env
php artisan key:generate
```

Edit `.env` with your database credentials:
```env
DB_HOST=127.0.0.1
DB_DATABASE=electrostock
DB_USERNAME=root
DB_PASSWORD=your_password
```

### Step 3 — Database Setup

```bash
# Create the database first in MySQL:
mysql -u root -p -e "CREATE DATABASE electrostock CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Run migrations
php artisan migrate

# Seed sample data (branches, users, products, inventory)
php artisan db:seed
```

### Step 4 — Frontend Build

```bash
npm install
npm run dev       # For development (hot reload)
# OR
npm run build     # For production
```

### Step 5 — Start the Backend

```bash
php artisan serve
# App will be available at http://localhost:8000
```

---

### Step 6 — AI Engine Setup (Optional but Recommended)

```bash
cd ai-engine
python -m venv venv

# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env   # Configure DB credentials

python app.py
# AI Engine runs at http://localhost:5000
```

Update your main `.env`:
```env
AI_ENGINE_URL=http://localhost:5000
AI_ENGINE_TOKEN=your-ai-engine-token
```

---

## 👤 Default Login Credentials (after seeding)

| Role | Email | Password |
|------|-------|----------|
| **Owner** | owner@electrostock.com | password |
| **Branch Manager 1** | manager1@electrostock.com | password |
| **Branch Manager 2** | manager2@electrostock.com | password |
| **Sales Staff 1** | staff1@electrostock.com | password |
| **Sales Staff 2** | staff2@electrostock.com | password |

---

## 📁 Project Structure

```
electrostock/
├── app/
│   ├── Http/
│   │   ├── Controllers/Api/     # All API controllers
│   │   └── Middleware/          # CheckRole middleware
│   ├── Models/                  # Eloquent models
│   └── Providers/
├── database/
│   ├── migrations/              # 16 migration files
│   └── seeders/                 # DatabaseSeeder with sample data
├── routes/
│   ├── api.php                  # All API routes
│   └── web.php                  # SPA catch-all
├── resources/
│   ├── js/
│   │   ├── App.jsx              # Main router
│   │   ├── pages/               # All React page components
│   │   ├── components/          # Layout, shared components
│   │   ├── hooks/               # useAuthStore (Zustand)
│   │   └── utils/               # Axios API instance
│   ├── css/app.css              # Tailwind CSS
│   └── views/app.blade.php      # SPA shell
├── ai-engine/
│   ├── app.py                   # Flask entry point
│   ├── db.py                    # MySQL connection helper
│   └── routes/
│       ├── forecast.py          # Demand forecasting
│       ├── crosssell.py         # Market basket analysis
│       ├── insights.py          # Performance insights
│       ├── feedback.py          # Sentiment analysis
│       └── train.py             # Model training trigger
├── .env.example
├── composer.json
├── package.json
├── vite.config.js
└── tailwind.config.js
```

---

## 🔌 API Reference

All API routes are prefixed with `/api/`. Authentication uses Bearer tokens via Laravel Sanctum.

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login and get token |
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/logout` | Logout (invalidate token) |
| GET  | `/api/auth/me` | Get current user |

### Core Resources
| Resource | Base URL | Notes |
|----------|----------|-------|
| Products | `/api/products` | CRUD + barcode lookup |
| Inventory | `/api/inventory` | Stock levels, add stock, low-stock |
| Sales | `/api/sales` | POS sales, returns, receipts |
| Purchase Orders | `/api/purchase-orders` | Full PO lifecycle |
| Stock Transfers | `/api/stock-transfers` | Request, approve, complete |
| Branches | `/api/branches` | Owner-only create/delete |
| Suppliers | `/api/suppliers` | Full CRUD |
| Categories | `/api/categories` | Full CRUD |
| Users | `/api/users` | Owner-only user management |
| Notifications | `/api/notifications` | Read, mark-read, delete |

### AI / Analytics
| Endpoint | Description |
|----------|-------------|
| GET `/api/ai/demand-forecast` | 30-day demand forecasts |
| GET `/api/ai/cross-sell` | Product association rules |
| GET `/api/ai/performance-insights` | Top/slow products |
| GET `/api/ai/feedback-analysis` | Aggregated sentiment |
| POST `/api/ai/train` | Trigger model retraining |

### Reports
| Endpoint | Description |
|----------|-------------|
| GET `/api/reports/sales` | Full sales report |
| GET `/api/reports/inventory` | Inventory report |
| GET `/api/reports/branch/{id}` | Branch-specific report |
| GET `/api/reports/consolidated` | Multi-branch comparison (owner) |

---

## 🏗️ Database Schema

The system uses **16 tables**:

`branches` · `users` · `categories` · `suppliers` · `products` · `inventory` · `customers` · `sales` · `sale_items` · `purchase_orders` · `purchase_order_items` · `stock_transfers` · `notifications` · `customer_feedback` · `ai_predictions` · `personal_access_tokens`

---

## 🤖 AI Engine Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/forecast` | GET | Demand forecasting for all products |
| `/forecast/product/{id}` | GET | Single product forecast |
| `/cross-sell` | GET | Product association rules |
| `/insights` | GET | Performance insights |
| `/feedback` | POST | Sentiment analysis |
| `/feedback/product/{id}` | GET | Product feedback summary |
| `/train` | POST | Trigger model training |
| `/health` | GET | Health check |

---

## 🔐 Role-Based Access Control

| Feature | Owner | Branch Manager | Sales Staff |
|---------|-------|---------------|-------------|
| View Dashboard | ✅ All branches | ✅ Own branch | ✅ Own branch |
| Process Sales (POS) | ✅ | ✅ | ✅ |
| Manage Products | ✅ | ✅ | ❌ |
| Manage Inventory | ✅ | ✅ | ❌ |
| Approve Transfers | ✅ | ❌ | ❌ |
| Manage Branches | ✅ | ❌ | ❌ |
| Manage Users | ✅ | ❌ | ❌ |
| AI Analytics | ✅ | ✅ | ❌ |
| Consolidated Reports | ✅ | ❌ | ❌ |

---

## 📊 Non-Functional Requirements Met

- ✅ **Performance**: API responses < 3 seconds, sales < 3 seconds
- ✅ **Security**: Bearer token auth, role-based access, HTTPS-ready
- ✅ **Usability**: Simple 3-click navigation, intuitive POS interface
- ✅ **Scalability**: Modular architecture, easy branch addition
- ✅ **Reliability**: DB transactions for all financial operations

---

## 📝 Notes for Submission

- **Muhammad Umair Naseer**: Inventory Management, Product Catalog, Sales/POS modules + AI cross-sell & performance insights submodules
- **Arsalan Ali**: Purchase Orders, Branch Management, Notifications + AI demand forecasting & feedback analysis submodules

---

*ElectroStock — Built with ❤️ at COMSATS University Islamabad, Wah Campus*
