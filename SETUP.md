# ⚡ ElectroStock — XAMPP Setup Guide

## Prerequisites
- XAMPP (PHP 8.1+, MySQL, Apache)
- Composer: https://getcomposer.org
- Node.js 18+: https://nodejs.org
- Python 3.10+ (optional, for AI engine)

---

## Step-by-Step Setup

### 1. Install PHP dependencies
```bash
cd electrostock
composer install
```

### 2. Configure environment
```bash
cp .env.example .env
php artisan key:generate
```

Edit `.env` — at minimum set your DB password:
```env
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173

DB_HOST=127.0.0.1
DB_DATABASE=electrostock
DB_USERNAME=root
DB_PASSWORD=          # blank if XAMPP default
```

---

## 📧 Email Verification Setup (Required)

Registration sends a real verification email. Choose one option:

### Option A — Mailtrap (Recommended for development/demo)
Safe sandbox: emails go to Mailtrap inbox, NOT real inboxes.

1. Sign up free at https://mailtrap.io
2. Go to: Email Testing → Inboxes → (your inbox) → SMTP Settings → Laravel
3. Copy credentials into `.env`:

```env
MAIL_MAILER=smtp
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USERNAME=your_mailtrap_username
MAIL_PASSWORD=your_mailtrap_password
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS="noreply@electrostock.com"
MAIL_FROM_NAME="ElectroStock"
```

### Option B — Gmail SMTP (Real email delivery)
Sends real emails to real inboxes.

1. Enable 2-Factor Authentication on your Gmail account
2. Go to: Google Account → Security → 2-Step Verification → App Passwords
3. Generate an App Password for "Mail"
4. Copy into `.env`:

```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=yourgmail@gmail.com
MAIL_PASSWORD=your_16_char_app_password
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS="yourgmail@gmail.com"
MAIL_FROM_NAME="ElectroStock"
```

---

### 3. Create the MySQL database
Open phpMyAdmin → New → Name: `electrostock` → Collation: `utf8mb4_unicode_ci` → Create

Or via terminal:
```bash
mysql -u root -p -e "CREATE DATABASE electrostock CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### 4. Set your real Gmail addresses in the seeder
Open `database/seeders/DatabaseSeeder.php` and replace the placeholder emails:
```php
'email' => 'umairnaseer@gmail.com',   // ← YOUR REAL GMAIL
'email' => 'arsalanali@gmail.com',    // ← YOUR REAL GMAIL
```

### 5. Run migrations + seed
```bash
php artisan migrate
php artisan db:seed
```
Seeded users have `email_verified_at` set — they can log in immediately.

### 6. Install & build frontend
```bash
npm install
npm run dev
```

### 7. Start the Laravel server
```bash
php artisan serve
# Runs at http://localhost:8000
```

### 8. Open the app
Go to: **http://localhost:5173** (Vite dev server)

---

## Login Credentials (after seeding)

| Role | Email | Password |
|------|-------|----------|
| **Owner** | umairnaseer@gmail.com *(change to yours)* | password123 |
| **Owner** | arsalanali@gmail.com *(change to yours)*  | password123 |
| **Manager 1** | manager.branch1@gmail.com | password123 |
| **Manager 2** | manager.branch2@gmail.com | password123 |
| **Staff** | salesstaff1@gmail.com | password123 |

---

## How Email Verification Works

```
User registers → Verification email sent → User clicks link in inbox
      ↓                                            ↓
"Check your inbox"                     Redirected to /login?verified=1
                                                    ↓
                                           Green banner shown
                                                    ↓
                                           User signs in ✅
```

- Links expire after **60 minutes**
- Users can request a **resend** from the login page
- Seeded users skip verification (already marked as verified)
- If email changed in profile settings → new verification email sent automatically

---

## Two Terminals Required

```bash
# Terminal 1 — Laravel API backend
php artisan serve          # http://localhost:8000

# Terminal 2 — Vite React frontend
npm run dev                # http://localhost:5173
```

Open your browser at **http://localhost:5173**

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `Could not open input file: artisan` | Make sure you are inside the `electrostock/` folder |
| `Class not found` | Run `composer dump-autoload` |
| Emails not sending | Check MAIL_* values in `.env`, run `php artisan config:clear` |
| Verification link expired | Click "Resend verification email" on the login page |
| DB connection refused | Ensure MySQL is running in XAMPP Control Panel |
| Port 8000 in use | Run `php artisan serve --port=8080` and update `APP_URL` |
| `npm: command not found` | Install Node.js from https://nodejs.org |
