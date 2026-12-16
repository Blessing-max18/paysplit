# PaySplit — 5-minute demo guide

For someone who did not build PaySplit and has to record a 5-minute video of it
working.

Five minutes is tight. The single biggest decision in this guide: **do the setup
off camera, record only the payoff.** Signing up, verifying an email and doing
KYC takes three minutes of the five and shows almost nothing. Have an account
already built, start the recording at the split, and mention the earlier steps in
one sentence over a quick scroll.

- **App:** https://paysplit-frontend.onrender.com
- **API:** https://paysplit-njuw.onrender.com

---

## 1. What you need from the project owner

| What | Why |
|---|---|
| **Admin login** (email + password) | Only an admin can send the salary that triggers the split |
| **A bank code + 10-digit account the payment sandbox accepts** | Adding a recipient verifies the account against the live provider |
| Confirmation that `SANDBOX_MODE=true` | Lets identity verification pass without a real BVN |

If the owner has already created their administrator, `/admin/signup` is closed
and the setup key is no use to you — you need their actual login, or ask them to
grant admin to an account you create from **Admin → Settings → Administrators**.

You also need an email inbox you control, for the signup code. Gmail
plus-addressing works: `yourname+paysplit1@gmail.com`.

---

## 2. Before you hit record

**Wake both services.** They sleep after 15 minutes idle and take about 50
seconds to start. Open https://paysplit-njuw.onrender.com/health, wait for the
JSON, then open the app. Recording the cold start costs you 50 of your 300
seconds.

**Keep the admin in a private window — a second ordinary window will not do.**
The user app and the admin portal are the same site and share one stored
session, and the app deliberately keeps windows in step, so signing in as the
administrator anywhere in your normal browser signs you out as the user. Any of
these keeps them apart:

- a **private / incognito window** (simplest)
- a **different browser** — Chrome for the user, Firefox for the admin
- a **separate browser profile**

Opening a second ordinary window of the same browser does **not** work: both
windows share the same storage, and the second sign-in is pushed into the first
immediately. Decide which is which before you record, and never swap them.

**Build the account first, off camera** (section 3). Then record (section 4).

---

## 3. Off-camera setup (~10 minutes, done once)

Do all of this before recording. If a take goes wrong, only the recording has to
be redone — not this.

1. **Sign up** with your email, password `DemoPassword123!`, and verify with the
   emailed code. Verification signs you straight in.
2. **KYC** — Country Nigeria, phone `+2348012345678`; then BVN `22222222222`,
   date of birth `1990-01-01`; then the selfie step (allow the camera now, so the
   permission prompt is never in your footage). Sandbox approves it immediately
   and provisions the salary account.
3. **Setup wizard** (`/setup`) — monthly salary `500000`, payday `28`; a wallet
   called `Savings Pot`; the recipient the owner gave you; then two rules:

| Name | Destination | Method | Value | Priority |
|---|---|---|---|---|
| `Savings` | Wallet → Savings Pot | Percentage | `30` | 1 |
| `Family` | Recipient | Fixed amount | `25000` | 2 |

Make sure both rules are **Active**, not Draft — a draft rule is deliberately
ignored.

4. **Sign the admin in** in the private window, at `/admin/login` (there's an
   "Administrator sign-in" link at the bottom of the normal login page), and
   navigate to **Manage Users → your demo user** so it's ready on screen.
5. **Do not send the salary yet.** That's the first thing you record.

> **No usable test bank account?** Point both rules at wallets instead (30% to
> Savings Pot, ₦25,000 to a second wallet called `Rent`). The split demonstrates
> just as well; you simply don't show an outbound bank transfer.

---

## 4. The recording — five parts, ~4:30

### 0:00–0:40 · What this is

On the user's **Dashboard**, with rules already set up.

> "This is PaySplit. A salary lands in a dedicated account, and it's split
> automatically by rules the user set up in advance. This account has two: thirty
> percent into a savings wallet, and twenty-five thousand naira to a family
> member's bank account. The salary is five hundred thousand."

Scroll **Rules** so both are visible. **Say the target numbers out loud now** —
₦150,000, ₦25,000, ₦325,000 left. That's what makes the next minute land: the
viewer is checking your arithmetic, not being told a result.

### 0:40–1:20 · Send the salary (admin window)

Switch to the private window, already on the user's admin page.

Point at **"2 active rules will run on arrival."** — the rules are live before
any money moves. Type `500000` in **Amount (₦)** — note it formats to `500,000`
as you type — and press **Send**.

> "₦500,000 credited and the split has run."

The pay-in shows **CONFIRMED** straight away. Say plainly that this is a test
salary — real ones arrive by bank transfer into the account the user was issued.

### 1:20–3:00 · Where the money went (user window)

This is the heart of it. Move slowly and let each number land.

| Page | Point at |
|---|---|
| **Dashboard** | ₦325,000.00 left — the number you predicted |
| **Wallets** | Savings Pot holding ₦150,000.00, funded by nothing but a rule |
| **Splits** → open the run | ₦500,000 in, ₦175,000 allocated, each rule with its own line and status |
| **Transactions** | The salary arriving and each payout leaving, with destination and status |

### 3:00–4:00 · It refuses to do the wrong thing

Pick **two** of these. They're the strongest minute in the video, because anyone
can film a happy path.

1. **Delete a recipient a rule still pays.** Refused: *"1 split rule sends money
   to this recipient. Delete or repoint them first."* No silent data loss.
2. **A rule of 150%.** Refused before it reaches the server.
3. **A wrong password on the login page.** The error appears on the form and your
   typed email stays — you aren't thrown out as though your session expired.

### 4:00–4:30 · Close

**Transactions → Export Statement CSV.** Open the file on camera: one row per
transaction. Then one closing line about what the app does.

---

## 5. Don't point the camera at these

- **The bell icon** goes to Settings; there's no notifications inbox page.
- **The search button** in the top bar isn't wired up.
- **"Change profile photo"** and **"Contact support"** aren't implemented.
- **International identity verification** is explicitly unavailable.
- Old pay-ins may read **"Awaiting provider"** or **FAILED** in the admin panel.
  Those predate test salaries being credited directly. Use a fresh user, or
  ignore them.

---

## 6. Troubleshooting

| Symptom | Fix |
|---|---|
| Render loading screen, ~50s | Open `/health` and wait before recording |
| No verification email | Check spam; use resend; try plus-addressing |
| KYC rejected | Ask the owner to confirm `SANDBOX_MODE=true`; don't use `00000000000`, which is the deliberate "not found" case |
| "We could not verify this account" | Ask the owner for a bank/account pair the sandbox accepts, or use wallet-only rules |
| `/admin/signup` says an administrator exists | Use the owner's login, or have them grant you admin |
| Signed out mid-demo | User and admin were in the same browser. Put the admin in a private window or another browser |
| The split didn't run | Rules are Draft, not Active; or KYC isn't approved |

---

## 7. If you have a 10-minute budget instead

Record the setup too, in this order: signup and the emailed code (60s), KYC
including the live selfie (90s), the salary account reveal (30s), then the wizard
building the wallet, recipient and rules (2 min) — then the five parts above.
