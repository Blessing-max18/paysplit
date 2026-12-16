# PaySplit

**Automate salary partitions that ignite financial clarity.**

PaySplit is a full-stack fintech web application that splits a salary the moment
it lands. A user is issued a dedicated bank account, sets rules in advance — a
percentage into a savings wallet, a fixed amount to a family member's bank
account — and when a salary arrives those rules run, money moves, and every
naira is accounted for.

## Live demo

- **Frontend:** [paysplit-frontend.onrender.com](https://paysplit-frontend.onrender.com)
- **Backend API:** [paysplit-njuw.onrender.com](https://paysplit-njuw.onrender.com)

Recording a walkthrough? See **[docs/DEMO-GUIDE.md](docs/DEMO-GUIDE.md)** — a
timed 5-minute script, what to show, and what to keep off camera.

---

## Contents

- [Features](#features)
- [How a split actually works](#how-a-split-actually-works)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Running it locally](#running-it-locally)
- [Environment variables](#environment-variables)
- [Administrator access](#administrator-access)
- [Testing](#testing)
- [Conventions worth knowing before you read the code](#conventions-worth-knowing-before-you-read-the-code)
- [API overview](#api-overview)
- [Deployment](#deployment)

---

## Features

- **Salary account provisioning** — each verified user is issued a dedicated
  virtual account to receive salary into.
- **Wallets** — categorised pockets (Savings, Rent, Bills, Emergency…) with
  optional budget targets.
- **Recipients** — external bank accounts as split destinations, with the
  account name resolved from the payment provider before saving.
- **Split rules** — fixed-amount or percentage, with a priority that decides the
  order money is taken out when there isn't enough for everything.
- **Automatic execution** — rules run when a salary is confirmed; splits can
  also be previewed and run by hand.
- **KYC** — BVN/NIN lookup plus a selfie match and liveness check, with a
  sandbox mode for development.
- **Double-entry ledger** — every movement is recorded on both sides, so a
  balance is derived rather than stored and edited.
- **Transactions and statements** — a merged feed of salary arrivals and
  payouts, searchable, paged, and exportable as CSV.
- **Email notifications** — with per-category switches; account and security
  mail is always sent.
- **Admin portal** — user management, salary oversight, administrator
  management, and a test-salary tool that exercises the whole split.

---

## How a split actually works

Worth understanding before reading the code, because it is the spine of the app.

1. **Money arrives.** Either a real bank transfer into the user's virtual
   account, confirmed by a provider webhook (`POST /api/v1/webhooks/hepaid`), or an
   admin's **test salary**, which is simulated and credited directly.
2. **`SalaryService.recordPayIn`** writes a `SalaryPayment`, credits the ledger,
   and notifies the user. Both routes above end up here, so a test salary and a
   real one take the same path.
3. **`ExecutionsService.runAuto`** loads the user's active rules in priority
   order and creates a `SplitExecution` with one `Allocation` per rule. An
   allocation that cannot be funded is recorded as skipped, with a reason,
   rather than silently dropped.
4. **Wallet allocations** move money inside the ledger. **Recipient allocations**
   create a `Transfer`, which is dispatched to the payment provider and then
   reconciled by a background job until it succeeds or fails for good.
5. **Background jobs** (`src/jobs.ts`) reconcile transfers, catch up on any
   salary whose split did not run, and send payday reminders.

---

## Tech stack

### Frontend

| Technology | Purpose |
|---|---|
| Next.js 16 (App Router) | React framework, with a rewrite proxying `/api` to the backend |
| TypeScript | Type safety |
| Tailwind CSS v4 | Styling |
| React Query (TanStack v5) | Server state and caching |
| React Hook Form + Zod v4 | Forms and validation |
| Zustand | Auth state, persisted to `localStorage` |
| Axios | HTTP client with a token-refresh interceptor |
| Playwright | Browser tests against the real app |

### Backend

| Technology | Purpose |
|---|---|
| Express 5 | HTTP framework |
| Prisma + PostgreSQL | Data access and migrations |
| Argon2 | Password hashing |
| JWT | Access tokens (15 min) and rotating refresh tokens (30 days) |
| node-cron | Reconciliation, catch-up and reminder jobs |
| Pino | Structured logging |
| Jest + Supertest | Integration tests against a real database |

**Outbound integrations** are behind interfaces in `src/providers`, so tests run
against fakes rather than live gateways:

- **Payments** — HePaid (virtual accounts, transfers, bank resolution)
- **Identity** — Dojah, or a sandbox provider when `SANDBOX_MODE=true`
- **Email** — Brevo if `BREVO_API_KEY` is set, else Resend if `RESEND_API_KEY`
  is set, else SMTP

---

## Project structure

```
paysplit/
├── backend/
│   ├── prisma/              # Schema and migrations
│   └── src/
│       ├── config/          # Environment schema and validation
│       ├── lib/             # Ledger helpers, crypto, admin bootstrap
│       ├── middleware/      # Auth, validation, rate limiting, errors
│       ├── providers/       # Payment, identity and email integrations
│       ├── routes/          # HTTP layer: validation in, JSON out
│       ├── services/        # Business logic (the interesting part)
│       ├── scripts/         # Admin seeding, API type generation
│       ├── container.ts     # Wires services and providers together
│       └── jobs.ts          # Scheduled reconciliation and catch-up
│   └── tests/
│       ├── e2e/             # Integration tests against a real database
│       └── support/         # Harness, fakes, and a fake API for browser tests
├── frontend/
│   ├── e2e/                 # Playwright specs and seeding helpers
│   └── src/
│       ├── app/
│       │   ├── (auth)/      # Login, signup, verification, password reset
│       │   ├── (dashboard)/ # Wallets, rules, splits, transactions, settings
│       │   ├── (onboarding)/# Welcome, KYC, salary account
│       │   └── (admin)/     # Admin portal
│       ├── components/      # Shared UI
│       ├── hooks/           # One React Query hook module per API domain
│       ├── lib/             # API client, formatting
│       ├── stores/          # Zustand auth store
│       └── types/           # Hand-written types + generated-api.ts
└── docs/
    └── DEMO-GUIDE.md        # Recording a walkthrough
```

---

## Running it locally

### Prerequisites

- Node.js 20+
- A PostgreSQL database
- Docker (only for running the test suites)

### Backend

```bash
cd backend
npm install

cp .env.example .env
# Fill it in — see the table below. PORT=4000 is suggested so it does not
# collide with the frontend's 3000.

npx prisma migrate deploy
npm run start:dev          # not `npm run dev`
```

### Frontend

```bash
cd frontend
npm install

cat > .env.local <<'EOF'
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_USE_MOCKS=false
EOF

npm run dev
```

The app runs at `http://localhost:3000` and proxies `/api` to the backend.

> **Note on required credentials.** The backend validates its whole environment
> at boot and refuses to start if anything is missing, including
> `HEPAID_SECRET_KEY` and `HEPAID_WEBHOOK_SECRET`. To work on the app without
> payment credentials, run the test suites — or the fake API
> (`npm run test:fake-api`), which serves the real routes and services against
> in-memory fakes.

---

## Environment variables

### Backend

**Required** — the server will not start without these:

| Variable | Notes |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `APP_URL` | The frontend's URL, used for CORS and links in email |
| `JWT_ACCESS_SECRET` | 32+ characters — `openssl rand -base64 48` |
| `JWT_REFRESH_SECRET` | 32+ characters, different from the above |
| `ENCRYPTION_KEY` | Exactly 64 hex characters — `openssl rand -hex 32` |
| `HEPAID_SECRET_KEY` | Payment provider key, begins `hp_` |
| `HEPAID_WEBHOOK_SECRET` | Webhook signing secret, begins `whsec_` |

**Optional:**

| Variable | Default | Notes |
|---|---|---|
| `NODE_ENV` | `development` | |
| `PORT` | `3000` | Use `4000` locally to avoid the frontend's port |
| `SANDBOX_MODE` | `false` | `true` uses the sandbox identity provider |
| `HEPAID_BASE_URL` | HePaid dev | |
| `DOJAH_APP_ID`, `DOJAH_SECRET_KEY`, `DOJAH_BASE_URL` | — | Live identity verification |
| `BREVO_API_KEY` | — | Preferred email provider if set |
| `RESEND_API_KEY` | — | Used if Brevo is not set |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Gmail defaults | The fallback email provider |
| `EMAIL_FROM`, `EMAIL_FROM_NAME` | — | Sender identity |
| `ADMIN_SETUP_KEY` | empty | Enables the one-time admin signup; empty disables it |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | empty | A starting administrator — see below |
| `KYC_MIN_FACE_MATCH` | `90` | Minimum selfie match score |
| `KYC_MIN_LIVENESS` | `80` | Minimum liveness score |
| `LIMIT_PER_TRANSFER_KOBO` | `100000000` | ₦1,000,000 per transfer |
| `LIMIT_DAILY_PAYOUT_KOBO` | `500000000` | ₦5,000,000 per day |

### Frontend

| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend base URL |
| `NEXT_PUBLIC_USE_MOCKS` | `false` for the real API |

---

## Administrator access

The admin portal lives at `/admin`, reachable from the **Administrator sign-in**
link at the bottom of the login page. There are three ways to get a first
administrator, and all of them refuse to act once one exists:

1. **At boot** — set `ADMIN_EMAIL` and `ADMIN_PASSWORD`. If the database has no
   administrator, that account is created, already verified. It will not reset a
   password or add a second admin to a running system; an existing account with
   that address is promoted without its password being touched.
2. **From the UI** — set `ADMIN_SETUP_KEY`, then visit `/admin/signup` and use
   the key. This works exactly once per deployment.
3. **From a shell** — `npm run seed:admin -- <email> <password>`.

After the first one, further administrators are granted from **Admin → Settings
→ Administrators**, which records who granted what. An admin cannot revoke
themselves, and the last administrator cannot be revoked at all.

> **Credentials never belong in this repository.** Set them where the deployment
> keeps its other secrets. A password committed here is a password that everyone
> who can read this repository has.

### Testing both sides at once

The user app and the admin portal are the same origin and share one session in
`localStorage` — and the app deliberately syncs that across windows, so signing
in as an administrator in a second ordinary window signs you out as the user in
the first. To use both at the same time, put one of them in a **private window**,
a **different browser**, or a **separate browser profile**. Two normal windows
will not do.

---

## Testing

The suites are the documentation of what this app guarantees.

```bash
# Backend: integration tests against a real PostgreSQL in Docker
cd backend
npm run test              # starts the test database, then runs the suite
npm run test:e2e          # suite only, if the database is already up
npm run test:db:down      # stop the test database

# Frontend: browser tests against the real app, API wired to fakes
cd frontend
npm run test:e2e
npm run test:e2e:ui       # interactive
```

- The backend suite runs against a **throwaway PostgreSQL** on port 55432 with
  no volume, started by `docker-compose.test.yml`. It truncates every table
  between tests, so it refuses outright to run against anything that is not
  localhost.
- The browser suite starts the fake API and a production build of the frontend
  itself; no credentials and no live gateway are involved.
- `npm run typecheck` in the backend type-checks the source and the tests
  together.

### Generated API types

`backend/src/scripts/generate-api-types.ts` reads the service layer and writes
`frontend/src/types/generated-api.ts`:

```bash
cd backend && npm run generate:types
```

Re-run it whenever a response shape changes. The frontend re-exports those types
rather than redeclaring them, so a field the server stopped sending becomes a
compile error instead of `undefined` on a page.

---

## Conventions worth knowing before you read the code

- **Money is kobo, everywhere.** Stored as `BigInt`, named `...Kobo`, and
  divided by 100 only for display. Any field labelled in naira in the UI is
  converted at the boundary.
- **Routes are thin.** Validation with Zod, then a service call. The logic lives
  in `src/services`.
- **Dependencies are injected** through `src/container.ts`, which is why tests
  can swap in fakes for payments, email and identity without stubbing modules.
- **Writes that move money are idempotent.** Admin pay-ins take an
  `Idempotency-Key`, salary payments are unique per provider reference, and
  transfers are keyed by their own reference.
- **Authorisation is read from the database**, not from the JWT, so granting or
  revoking admin takes effect on the next request rather than the next login.
- **The ledger is double-entry.** Balances are derived from entries; nothing
  updates a balance column directly.

---

## API overview

All endpoints are prefixed with `/api/v1`. Health check at `/health`.

| Domain | Endpoints |
|---|---|
| **Auth** | signup, login, logout, refresh, verify-email, resend-verification, forgot/reset password, me, change-password, admin-signup |
| **Wallets** | CRUD, move-to-salary |
| **Beneficiaries** | CRUD, bank list, resolve account |
| **Rules** | CRUD, activate, pause |
| **Splits** | preview, run, list, detail |
| **Transactions** | merged feed with paging and search, CSV statement |
| **KYC** | status, identity, selfie |
| **Salary account** | get, provision |
| **Notifications** | list, unread count, mark read |
| **Dashboard** | composite overview |
| **Admin** | stats, users, salary payments, pay-ins, administrators |
| **Webhooks** | payment provider callbacks (signature-verified) |

---

## Deployment

Both services run on [Render](https://render.com), with PostgreSQL on Neon.

- **Backend** — `npm start`, which runs `prisma migrate deploy` before the
  server, so migrations apply on every deploy.
- **Frontend** — `next build` then `next start`.

On Render's free tier a service sleeps after 15 minutes of inactivity and takes
roughly 50 seconds to wake. Scheduled jobs do not run while it sleeps; an
uptime pinger against `/health` keeps it awake if that matters.

---

## Author

**Blessing Olukunle** — [GitHub](https://github.com/Blessing-max18)
