# 📧 Email Verification Setup Guide

ElectroStock uses **real email verification**. When a user registers, they receive
a verification link in their actual inbox. They cannot log in until they click it.

---

## How it works

1. User fills in registration form with their real email (e.g. `you@gmail.com`)
2. System sends a **signed verification link** to that email (expires in 60 min)
3. User clicks the link → redirected to login page with "✅ Email verified!"
4. User can now sign in

---

## Step 1 — Choose a mail provider

### Option A: Mailtrap (Recommended for development/testing)

Emails go into a **safe test inbox** — they never reach real inboxes.
Perfect for development and FYP demos.

1. Go to https://mailtrap.io and sign up (free)
2. Click **Email Testing → Inboxes → My Inbox**
3. Click **Show Credentials** → choose **Laravel** from the dropdown
4. Copy the credentials into your `.env`:

```env
MAIL_MAILER=smtp
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USERNAME=abc123def456      ← paste from Mailtrap
MAIL_PASSWORD=xyz789ghi012      ← paste from Mailtrap
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS="noreply@electrostock.com"
MAIL_FROM_NAME="ElectroStock"
```

✅ Verification emails will appear in your Mailtrap inbox.

---

### Option B: Gmail SMTP (Real email delivery)

Sends actual emails to real Gmail inboxes.

**Setup steps:**
1. Go to your Google Account → **Security**
2. Enable **2-Step Verification** (required)
3. Go to **Security → 2-Step Verification → App passwords**
4. Select app: **Mail**, device: **Other** → type "ElectroStock" → **Generate**
5. Copy the 16-character app password

```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=yourgmail@gmail.com
MAIL_PASSWORD=abcd efgh ijkl mnop    ← 16-char app password (no spaces)
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS="yourgmail@gmail.com"
MAIL_FROM_NAME="ElectroStock"
```

✅ Real verification emails will be sent to users' Gmail inboxes.

---

## Step 2 — Set FRONTEND_URL in .env

This tells the verification link where to redirect after clicking:

```env
FRONTEND_URL=http://localhost:5173
```

For production, change to your actual domain:
```env
FRONTEND_URL=https://yourdomain.com
```

---

## Step 3 — Make sure APP_URL is set correctly

```env
APP_URL=http://localhost:8000
```

The signed verification URL in the email is built from `APP_URL`,
so this must match your Laravel server address.

---

## Step 4 — Test it

1. Run `php artisan serve` (Terminal 1)
2. Run `npm run dev` (Terminal 2)
3. Open http://localhost:5173/register
4. Register with a real email address
5. Check your inbox (or Mailtrap inbox) for the verification email
6. Click "✅ Verify Email Address"
7. You'll be redirected to the login page with a success message
8. Sign in normally

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| No email received | Check spam/junk folder; verify `.env` credentials |
| "Invalid signature" error | Check `APP_URL` matches your Laravel server URL exactly |
| "Connection refused" on mail | Verify SMTP credentials; try port 465 with `ssl` encryption |
| Gmail "Less secure app" error | Use App Password (not your Gmail password) |
| Link expired | Links expire in 60 min — use "Resend verification email" on login page |

---

## Pre-seeded accounts skip verification

Accounts created by `php artisan db:seed` have `email_verified_at` set automatically,
so you can log in with them immediately without any email verification.

Only **new registrations through the UI** require email verification.
