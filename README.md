# PaySplit

**Automate salary partitions that ignite financial clarity.**

PaySplit is a full-stack fintech web application that allows users to automatically split their salary into wallets, beneficiary accounts, and savings — all based on customizable rules that execute when salary hits their account.

## Live Demo

- **Frontend:** [paysplit-frontend.onrender.com](https://paysplit-frontend.onrender.com)
- **Backend API:** [paysplit-njuw.onrender.com](https://paysplit-njuw.onrender.com)

## Features

- **Salary Account Provisioning** — Users receive a dedicated virtual account (Providus Bank) for receiving salary
- **Wallets** — Create categorized wallets (Savings, Bills, Investment, Emergency) with target goals
- **Beneficiaries (Destinations)** — Add external bank accounts as split destinations with bank resolution
- **Split Rules** — Define fixed-amount or percentage-based rules to automatically distribute salary across wallets and beneficiaries
- **Split Execution** — Preview and run splits manually, or let them auto-execute on payday
- **KYC Verification** — Identity verification via BVN/NIN with selfie matching (sandbox mode available)
- **Transaction History** — View salary payments, transfers, and ledger entries
- **Email Verification** — 6-digit code-based email verification on signup
- **Notifications** — In-app notifications with real-time unread count
- **Admin Portal** — Dashboard with user management, salary payment oversight, and manual pay-in creation

## Tech Stack

### Frontend

| Technology | Purpose |
|---|---|
| Next.js 16 (App Router) | React framework with SSR and API rewrites |
| TypeScript | Type safety |
| Tailwind CSS v4 | Styling |
| React Query (TanStack) | Server state management and caching |
| React Hook Form + Zod v4 | Form handling and validation |
| Zustand | Client auth state with localStorage persistence |
| Axios | HTTP client with token refresh interceptor |
| Lucide React | Icons |
| Sonner | Toast notifications |

### Backend

| Technology | Purpose |
|---|---|
| Express 5 | HTTP framework |
| TypeScript | Type safety |
| Prisma ORM | Database access and migrations |
| PostgreSQL | Primary database (hosted on Render) |
| Argon2 | Password hashing |
| JWT | Access tokens (15min) + refresh tokens (30 days) |
| Nodemailer | Email delivery via Gmail SMTP |
| node-cron | Scheduled salary processing |
| Pino | Structured logging |

## Project Structure

```
paysplit/
├── backend/
│   ├── prisma/              # Database schema and migrations
│   └── src/
│       ├── config/          # Environment config
│       ├── middleware/       # Auth, validation, rate limiting
│       ├── providers/       # KYC, bank, email providers
│       ├── routes/          # API route handlers
│       ├── services/        # Business logic
│       └── scripts/         # Admin seeding, utilities
├── frontend/
│   ├── public/images/       # Static assets
│   └── src/
│       ├── app/             # Next.js App Router pages
│       │   ├── (auth)/      # Login, signup, verify-email, reset-password
│       │   ├── (dashboard)/ # Dashboard, wallets, rules, transactions, settings
│       │   ├── (onboarding)/ # KYC, salary account, profile setup
│       │   └── (admin)/     # Admin portal
│       ├── components/      # Shared UI components
│       ├── hooks/           # React Query hooks for each API domain
│       ├── lib/             # API client, utilities, formatters
│       ├── stores/          # Zustand auth store
│       └── types/           # TypeScript type definitions
```

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL database
- Gmail account with App Password (for SMTP)

### Backend Setup

```bash
cd backend
npm install

# Create .env file
cp .env.example .env
# Fill in: DATABASE_URL, JWT_SECRET, JWT_REFRESH_SECRET, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, APP_URL

# Run database migrations
npx prisma migrate deploy

# Seed admin user (optional)
npx tsx src/scripts/seed-admin.ts admin@example.com yourpassword

# Start development server
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install

# Create .env.local file
echo 'NEXT_PUBLIC_API_URL=http://localhost:4000' > .env.local
echo 'NEXT_PUBLIC_USE_MOCKS=false' >> .env.local

# Start development server
npm run dev
```

The frontend runs at `http://localhost:3000` and proxies API requests to the backend via Next.js rewrites.

### Environment Variables

#### Backend

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `PORT` | Server port (default: 4000) |
| `APP_URL` | Frontend URL for CORS |
| `JWT_SECRET` | Access token signing secret |
| `JWT_REFRESH_SECRET` | Refresh token signing secret |
| `SMTP_HOST` | Email SMTP host (e.g. `smtp.gmail.com`) |
| `SMTP_PORT` | SMTP port (e.g. `587`) |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password or app password |
| `SMTP_FROM` | Sender email address |
| `SANDBOX_MODE` | `true` for sandbox KYC provider |

#### Frontend

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API base URL |
| `NEXT_PUBLIC_USE_MOCKS` | `true` to use mock data, `false` for real API |

## API Overview

All endpoints are prefixed with `/api/v1`.

| Domain | Endpoints |
|---|---|
| **Auth** | signup, login, logout, refresh, verify-email, resend-verification, forgot/reset password, me, change-password |
| **Wallets** | CRUD, move-to-salary |
| **Beneficiaries** | CRUD, bank list, resolve account |
| **Rules** | CRUD, activate, pause |
| **Splits** | Preview, run, list, detail |
| **Transactions** | Salary payments, transfers, ledger |
| **KYC** | Status, identity verification, selfie verification |
| **Salary Account** | Get, provision |
| **Notifications** | List, unread count, mark read |
| **Dashboard** | Composite overview data |
| **Admin** | Stats, users, salary payments, pay-ins |

## Deployment

Both frontend and backend are deployed on [Render](https://render.com):

- **Backend**: Web Service running Node.js
- **Frontend**: Web Service running Next.js (`npm start`)
- **Database**: PostgreSQL on Render

## Author

**Blessing Olukunle** — [GitHub](https://github.com/Blessing-max18)
