# PaySplit — demo recording guide

For someone who did not build PaySplit and needs to record a video of it working.

Everything below runs against the **live deployment**. You do not need to install
anything, clone the repo, or run a database. You need a browser, a webcam, and
about 15 minutes — which yields roughly 8 minutes of usable footage.

- **App:** https://paysplit-frontend.onrender.com
- **API:** https://paysplit-njuw.onrender.com

---

## 1. What PaySplit does, in one breath

A salary lands in a dedicated bank account. PaySplit immediately splits it
according to rules the user set up beforehand — a percentage into a savings
wallet, a fixed amount out to a family member's bank account, whatever they
chose — and shows exactly where every naira went. The demo is that sentence,
proved end to end.

---

## 2. Get these from the project owner before you start

You cannot finish the demo without the first two.

| What | Why | If you don't have it |
|---|---|---|
| **Admin login** (email + password), **or** the `ADMIN_SETUP_KEY` | Only an admin can send the test salary that triggers the split | The demo stops at part 5 |
| **A bank code + account number the payment sandbox will accept** | Adding a recipient verifies the account against the live payment provider | Use a wallet-only rule and skip the recipient (noted in part 4) |
| Confirmation that `SANDBOX_MODE=true` on the backend | Lets identity verification pass without a real BVN | KYC will reject you and nothing downstream works |

**On the admin account:** the app allows exactly one self-service administrator,
ever. If the owner has already created theirs, `/admin/signup` is closed and the
setup key is useless to you — you need their actual login, or ask them to open
**Admin → Settings → Administrators** and grant admin to an account you create.

You also need **an email inbox you control.** Signup sends a real verification
code. Gmail plus-addressing works well and keeps it tidy:
`yourname+paysplit1@gmail.com`. Use a fresh suffix for each take.

---

## 3. Three things that will ruin a take if you skip them

**Wake the backend first.** It sleeps after 15 minutes of no traffic and takes
about 50 seconds to start. Open https://paysplit-njuw.onrender.com/health and
wait for the JSON response *before* you hit record. Do the same for the app
itself. If you record the cold start, you get a Render loading screen on video.

**Use two separate browser windows — one normal, one private.** The user app and
the admin app live on the same domain and share one login slot in the browser. If
you sign in as the admin in the same window, you are signed out as the user, and
you will discover this halfway through the recording. Put the **user in the normal
window** and the **admin in a private/incognito window**, and never swap them.

**Allow camera access.** Identity verification ends with a live selfie. Grant the
permission before recording so the browser prompt isn't in your footage. If no
camera is available the page offers a photo upload instead — any photo works.

---

## 4. The numbers to use

These are chosen so the arithmetic is obvious on screen. Use them exactly.

| Thing | Value | Produces |
|---|---|---|
| Monthly salary | `500000` | ₦500,000.00 |
| Wallet | "Savings Pot", category Savings | — |
| Rule 1 | 30% → Savings Pot, priority 1 | ₦150,000.00 |
| Rule 2 | Fixed ₦25,000 → recipient, priority 2 | ₦25,000.00 |
| Left in the salary account | — | ₦325,000.00 |

Say the target numbers out loud *before* you send the salary. Then the reveal
lands, because the viewer is checking your arithmetic rather than being told.

---

## Part 1 — Sign up and verify the email (~60s)

1. Go to the app and choose **Sign up**.
2. Fill in first name, last name, and your email in the field labelled
   *Email or phone number* — type an email, not a phone number.
3. Use a password with upper, lower, digit and symbol: `DemoPassword123!`.
4. Submit. You land on the verification screen.
5. Fetch the 6-digit code from your inbox and enter it.

Verification signs you straight in — no second login. Worth narrating: that's a
deliberate detail, not an accident.

> **On camera:** show the email arriving. It proves the mail pipeline is real and
> takes four seconds.

---

## Part 2 — Identity verification (~90s)

This is the most visually interesting part of the app. Don't rush it.

Go to **KYC** (the app prompts you from the dashboard banner). Three steps:

1. **Profile basics** — Country `Nigeria`, phone `+2348012345678`.
2. **Identity** — region **Nigeria**, method **BVN**, number `22222222222`,
   date of birth any past date, e.g. `1990-01-01`.
   *In sandbox mode any 11-digit number works except `00000000000`, which is the
   deliberate "not found" case — a nice one to show if you want to demo a
   rejection.*
3. **Biometrics** — the oval camera frame, then **Take shot**. Sandbox approves it.

Approval is immediate and triggers two emails: identity verified, and salary
account ready.

> **Do not** pick the *International* option. It is honest about being
> unimplemented and tells you to use Nigeria — fine in the app, dead air on video.

---

## Part 3 — The salary account (~30s)

Open **Settings**. Under *Account Details* you now have a real account number, an
account name, and a bank. This is the account a salary would be paid into.

Narrate it as: *this is what the user gives their employer.*

---

## Part 4 — Wallet, recipient and rules (~2 min)

The quickest path is the guided wizard at **Setup**, which walks the four steps in
order: Income → Wallets → Recipients → Rules. You can also do each from its own
page (`Wallets → New`, `Beneficiaries → New`, `Rules → New`) if you prefer
showing the full pages on camera.

**Income** — monthly salary `500000`, payday `28`.

**Wallet** — name `Savings Pot`, category `Savings`. The budget target is
optional; if you fill it, type naira (`100000`), not kobo.

**Recipient** — this is the step that depends on the payment sandbox. Enter the
bank and 10-digit account number the owner gave you. The app resolves the real
account name from the provider before saving — that lookup is a genuine feature
worth pointing at. If it fails you'll see *"We could not verify this account"*;
see troubleshooting.

> **No usable test account?** Skip the recipient and make both rules point at
> wallets (e.g. 30% to Savings Pot, ₦25,000 to a second wallet called `Rent`).
> The split still demonstrates fully; you just don't show an outbound bank
> transfer.

**Rules** — create two:

| Name | Destination | Method | Value | Priority |
|---|---|---|---|---|
| `Savings` | Wallet → Savings Pot | Percentage | `30` | 1 |
| `Family` | Recipient → the one you added | Fixed amount | `25000` | 2 |

Watch the unit marker in the value box — `%` for percentage, `₦` for fixed. Make
sure each rule is **Active**, not Draft. A draft rule is deliberately ignored by
the engine, which is itself a good thing to mention.

Priority decides the order money is taken out, which matters when there isn't
enough to satisfy everything.

---

## Part 5 — Send the salary (admin) (~60s)

Switch to the **private window**.

1. Go to `/admin/login` and sign in with the admin account.
   *(Only if no admin exists yet: `/admin/signup`, using the `ADMIN_SETUP_KEY`.
   This works once per deployment and is then permanently closed.)*
2. **Manage Users** → find your demo user → open them.
3. In **Send Test Salary**, the panel confirms *"2 active rules will run on
   arrival."* — show that line; it proves the rules are live before any money
   moves.
4. Amount `500000` → **Send**.

You should see, immediately: **₦500,000.00 credited and the split has run**, and
the pay-in listed as **CONFIRMED**.

This is simulated money — real salaries arrive by bank transfer into the account
from part 3 and are confirmed by the provider. The test button exists so the
automation can be demonstrated without waiting for a real payday.

---

## Part 6 — Where the money went (~2 min)

Back to the **normal window**. This is the payoff; move slowly.

| Page | What to point at |
|---|---|
| **Dashboard** | ₦325,000.00 left after the split — the number you predicted |
| **Wallets** | Savings Pot holding ₦150,000.00, funded by nothing but a rule |
| **Splits** | The run: ₦500,000.00 base, ₦175,000.00 allocated |
| **Splits → open the run** | Per-rule breakdown, each line with its own amount and status |
| **Transactions** | The salary arriving and each payout leaving, with destinations and statuses |
| **Beneficiaries → the recipient** | Their transfer history and total allocated |

If you added a real recipient, its transfer may sit at *Pending* briefly before
the provider settles it. That's genuine behaviour — say so rather than waiting in
silence.

---

## Part 7 — Statement and settings (~45s)

**Transactions → Export Statement CSV** downloads a real CSV. Open it on camera: one
row per transaction, with amounts and destinations. It's a small thing that makes
an app feel finished.

**Settings** shows three email preferences — salary arrivals, split results,
payouts. Toggle one off and reload to show it persisted. The line underneath
explains that account and security email can't be switched off, which is a
deliberate decision worth repeating out loud.

The same page shows when the password was last changed and lets you change it.

---

## Part 8 — Guardrails (optional, and the strongest 90 seconds in the video)

Anyone can film a happy path. These show the app refusing to do the wrong thing.

1. **Deleting a recipient that money still flows to.** Go to the recipient you
   used in a rule and remove it. It is refused: *"1 split rule sends money to
   this recipient. Delete or repoint them first."* No silent data loss.
2. **A percentage over 100.** Create a rule for `150%`. Refused before it reaches
   the server.
3. **A wrong password.** On the login page, enter a bad password. The error
   appears on the form and your typed email stays put — you are not thrown out to
   a landing page as though your session expired.
4. **A test salary to an unverified user.** In the admin panel, open a user who
   hasn't finished KYC. The send panel explains why it can't be used instead of
   offering a button that fails.

---

## Known rough edges — don't point the camera at these

Honest list. None of them break anything; they just make for dead air.

- **"Allocated This Month" shows ₦0.00 for percentage rules** on the Rules page,
  and the allocation bar above it ignores them. The split itself is correct —
  the Splits page proves it — but this column only counts fixed-amount rules.
  Demo the **Splits** page instead of the Rules table when showing amounts.
- **The bell icon** goes to Settings. There is no notifications inbox page.
- **The search button** in the top bar isn't wired to anything.
- **"Change profile photo"** and **"Contact support"** are not implemented.
- **International identity verification** is explicitly not available.
- Old pay-ins may show **"Awaiting provider"** or **FAILED** in the admin panel.
  Those are from before test salaries were credited directly; new ones confirm
  instantly. Ignore them, or film a fresh user with no history.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Render loading screen, ~50s wait | Free tier went to sleep | Open `/health` and wait before recording. Optionally keep it awake with a free uptime pinger every 10 minutes |
| No verification email | Spam folder, or a typo'd address | Check spam; use the resend link; try plus-addressing on Gmail |
| KYC rejected | `SANDBOX_MODE` not enabled, or you used `00000000000` | Ask the owner to check the backend env var; use `22222222222` |
| "We could not verify this account" | The sandbox won't resolve that bank/account pair | Ask the owner for a known-good pair, or use wallet-only rules |
| `/admin/signup` says an administrator already exists | One-time setup already used | Use the owner's admin login, or have them grant you admin from Admin → Settings → Administrators |
| Signed out unexpectedly mid-demo | User and admin sessions in the same browser window | Normal window for the user, private window for the admin |
| Split didn't run | Rules are Draft, not Active; or KYC isn't approved | Activate the rules; finish KYC |

---

## Suggested running order for the edit

1. Problem statement over the landing page (20s)
2. Sign up + email verification (60s)
3. KYC including the selfie (90s)
4. Salary account reveal (30s)
5. Wallet, recipient, rules — state the expected numbers (2 min)
6. Admin sends ₦500,000 (60s)
7. The reveal: dashboard, wallets, split breakdown, transactions (2 min)
8. Guardrails (90s)
9. CSV export as the closer (20s)

Total ≈ 9 minutes.
