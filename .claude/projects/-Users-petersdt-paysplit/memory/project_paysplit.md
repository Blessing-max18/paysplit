---
name: project-paysplit
description: PaySplit fintech frontend - Next.js 14 web app for salary splitting, consuming a deployed REST API. 10-hour assessment budget.
metadata:
  type: project
---

PaySplit is a fintech salary-splitting app. The backend API is already deployed and stable.

**Why:** Full-stack assessment with 10-hour budget. User is building the web frontend.

**How to apply:** Prioritize core flows over polish. Build pages in this order: Auth → KYC → Dashboard → Wallets/Rules → Beneficiaries → Splits → Transactions → Settings → Admin (skip if no time).

**Tech stack:** Next.js 14+ (App Router), TypeScript strict, Tailwind CSS, React Query, React Hook Form + Zod, Axios with token refresh, Zustand for auth, Lucide icons, Sonner toasts.

**Figma file:** bXqCpR1H8bmm9mfERGU4x0 (connected via user's Figma account "bless"), session c948c019-5310-4c40-bd26-50afe3be563c.

**Design tokens (from Figma Style Guide):**
- Primary Blue: #0F324A (850) → #EBF6FE (50), main CTA: #33A7F5 (500)
- Grays: #323232 (850) → #F5F5F5 (50)
- Accents: Red #FF383C, Green #34C759, Orange #FF9538
- Background: #FFFFFF, Surface: #F7F7F7

**Money display:** Backend stores kobo (100 kobo = 1 naira). Display as ₦X,XXX.XX. Percentages as basis points (100 bps = 1%).

**API base:** NEXT_PUBLIC_API_URL/api/v1, JWT Bearer auth with 15min access + 30day refresh tokens.
