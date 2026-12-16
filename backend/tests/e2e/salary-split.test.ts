import request from 'supertest';
import { AllocationStatus } from '@prisma/client';
import {
  API,
  auth,
  createAdmin,
  createOnboardedUser,
  createVerifiedUser,
  getHarness,
  TestUser,
} from '../support/harness';

const { app } = getHarness();

async function createWallet(user: TestUser, name: string, category = 'SAVINGS') {
  const res = await request(app)
    .post(`${API}/wallets`)
    .set(auth(user))
    .send({ name, category })
    .expect(201);
  return res.body;
}

async function createBeneficiary(user: TestUser, name: string) {
  const res = await request(app)
    .post(`${API}/beneficiaries`)
    .set(auth(user))
    .send({ name, category: 'FAMILY', bankCode: '058', accountNumber: '0123456789' })
    .expect(201);
  return res.body;
}

/** Creates a rule and activates it — a DRAFT rule is ignored by the engine. */
async function createActiveRule(user: TestUser, body: Record<string, unknown>) {
  const res = await request(app).post(`${API}/rules`).set(auth(user)).send(body).expect(201);
  await request(app).post(`${API}/rules/${res.body.id}/activate`).set(auth(user)).expect(200);
  return res.body;
}

/**
 * Sends a test salary. It is credited and split before the call returns, so
 * there is nothing to wait for.
 */
async function sendSalary(admin: TestUser, user: TestUser, amountKobo: number) {
  const res = await request(app)
    .post(`${API}/admin/pay-ins`)
    .set(auth(admin))
    .set('Idempotency-Key', `pay-${Date.now()}-${Math.random()}`)
    .send({ userId: user.id, amountKobo })
    .expect(201);
  return res.body;
}

async function walletBalances(user: TestUser): Promise<Record<string, number>> {
  const res = await request(app).get(`${API}/wallets`).set(auth(user)).expect(200);
  return Object.fromEntries(res.body.map((w: any) => [w.name, Number(w.balanceKobo)]));
}

/** What is left in the salary account, read the way the web app reads it. */
async function salaryBalance(_admin: TestUser, user: TestUser): Promise<number> {
  const res = await request(app).get(`${API}/salary-account`).set(auth(user)).expect(200);
  return Number(res.body.availableBalanceKobo);
}

describe('salary split', () => {
  it('provisions a salary account once KYC is approved', async () => {
    const user = await createOnboardedUser();

    const res = await request(app).get(`${API}/salary-account`).set(auth(user)).expect(200);
    expect(res.body.accountNumber).toMatch(/^\d{10}$/);
    expect(res.body.bankName).toBeTruthy();
    // The client shows what is available to split, so it must come back here.
    expect(Number(res.body.availableBalanceKobo)).toBe(0);
  });

  it('reports the salary balance on the dashboard too', async () => {
    const admin = await createAdmin();
    const user = await createOnboardedUser();

    await sendSalary(admin, user, 7_500_000);

    const res = await request(app).get(`${API}/dashboard`).set(auth(user)).expect(200);
    expect(Number(res.body.salaryAccount.availableBalanceKobo)).toBe(7_500_000);
  });

  it('splits an incoming salary across wallets by percentage', async () => {
    const admin = await createAdmin();
    const user = await createOnboardedUser();

    const savings = await createWallet(user, 'Savings');
    const rent = await createWallet(user, 'Rent', 'RENT');

    await createActiveRule(user, {
      name: '30% to savings',
      destinationType: 'WALLET', destinationId: savings.id,
      method: 'PERCENT', percentage: 30, priority: 1,
    });
    await createActiveRule(user, {
      name: '20% to rent',
      destinationType: 'WALLET', destinationId: rent.id,
      method: 'PERCENT', percentage: 20, priority: 2,
    });

    await sendSalary(admin, user, 50_000_000); // ₦500,000

    const balances = await walletBalances(user);
    expect(balances.Savings).toBe(15_000_000); // ₦150,000
    expect(balances.Rent).toBe(10_000_000); // ₦100,000

    // The rest must still be sitting in the salary account — nothing vanishes.
    expect(await salaryBalance(admin, user)).toBe(25_000_000);
  });

  it('honours rule priority and skips a rule that would overdraw', async () => {
    const admin = await createAdmin();
    const user = await createOnboardedUser();

    const first = await createWallet(user, 'First');
    const second = await createWallet(user, 'Second');

    await createActiveRule(user, {
      name: 'takes most', destinationType: 'WALLET', destinationId: first.id,
      method: 'FIXED', amountKobo: 9_000_000, priority: 1,
    });
    await createActiveRule(user, {
      name: 'cannot fit', destinationType: 'WALLET', destinationId: second.id,
      method: 'FIXED', amountKobo: 5_000_000, priority: 2,
    });

    await sendSalary(admin, user, 10_000_000); // ₦100,000

    const balances = await walletBalances(user);
    expect(balances.First).toBe(9_000_000);
    expect(balances.Second).toBe(0); // skipped, not overdrawn
    expect(await salaryBalance(admin, user)).toBe(1_000_000);

    const list = await request(app).get(`${API}/splits`).set(auth(user)).expect(200);
    const detail = await request(app)
      .get(`${API}/splits/${list.body[0].id}`)
      .set(auth(user))
      .expect(200);
    // The engine's in-memory outcome (SKIP_*) is persisted as an AllocationStatus (SKIPPED_*).
    const statuses = detail.body.allocations.map((a: any) => a.status);
    expect(statuses).toContain(AllocationStatus.SUCCESS);
    expect(statuses).toContain(AllocationStatus.SKIPPED_INSUFFICIENT_FUNDS);
  });

  it('transfers to a beneficiary and never pays twice for one salary', async () => {
    const admin = await createAdmin();
    const user = await createOnboardedUser();
    const { payments } = getHarness();

    const beneficiary = await createBeneficiary(user, 'Family');
    await createActiveRule(user, {
      name: 'family', destinationType: 'BENEFICIARY', destinationId: beneficiary.id,
      method: 'FIXED', amountKobo: 2_500_000, priority: 1,
    });

    await sendSalary(admin, user, 10_000_000);

    expect(payments.transfers.size).toBe(1);
    expect([...payments.transfers.values()][0].status).toBe('SUCCESS');

    // A second salary is a second payout — that part is meant to happen.
    const send = () =>
      request(app)
        .post(`${API}/admin/pay-ins`)
        .set(auth(admin))
        .set('Idempotency-Key', 'one-click-sent-twice')
        .send({ userId: user.id, amountKobo: 10_000_000 })
        .expect(201);

    await send();
    expect(payments.transfers.size).toBe(2);

    // But the same click arriving twice is not. The idempotency key must stop
    // the second one before it credits anything or pays anybody.
    await send();
    expect(payments.transfers.size).toBe(2);
  });

  it('credits a test salary without waiting for the provider to confirm it', async () => {
    const admin = await createAdmin();
    const user = await createOnboardedUser();
    const wallet = await createWallet(user, 'Savings');
    await createActiveRule(user, {
      name: 'savings', destinationType: 'WALLET', destinationId: wallet.id,
      method: 'PERCENT', percentage: 30, priority: 1,
    });

    // A test salary used to open a real bank-transfer charge at the provider,
    // which settles only when somebody actually pays it. In production none
    // ever did: every test salary sat at "Awaiting provider" and was failed an
    // hour later. The fake provider settled instantly, so this suite never saw
    // it. Nothing is run between the send and these assertions on purpose.
    const payIn = await sendSalary(admin, user, 10_000_000);

    expect(payIn.status).toBe('CONFIRMED');
    expect((await walletBalances(user)).Savings).toBe(3_000_000);
    expect(await salaryBalance(admin, user)).toBe(7_000_000);
  });

  it('reports what each rule actually allocated this month', async () => {
    const admin = await createAdmin();
    const user = await createOnboardedUser();
    const savings = await createWallet(user, 'Savings');
    const rent = await createWallet(user, 'Rent');

    await createActiveRule(user, {
      name: 'thirty percent', destinationType: 'WALLET', destinationId: savings.id,
      method: 'PERCENT', percentage: 30, priority: 1,
    });
    await createActiveRule(user, {
      name: 'fixed rent', destinationType: 'WALLET', destinationId: rent.id,
      method: 'FIXED', amountKobo: 2_500_000, priority: 2,
    });

    await sendSalary(admin, user, 10_000_000);

    const rules = await request(app).get(`${API}/rules`).set(auth(user)).expect(200);
    const byName = Object.fromEntries(
      rules.body.map((r: any) => [r.name, Number(r.allocatedThisMonthKobo)]),
    );

    // The percentage rule is the point: it carries no amountKobo of its own, so
    // the page used to report ₦0 allocated however much it had moved.
    expect(byName['thirty percent']).toBe(3_000_000);
    expect(byName['fixed rent']).toBe(2_500_000);
  });

  it('counts nothing for a rule that has never run', async () => {
    const user = await createOnboardedUser();
    const wallet = await createWallet(user, 'Untouched');
    await createActiveRule(user, {
      name: 'never ran', destinationType: 'WALLET', destinationId: wallet.id,
      method: 'PERCENT', percentage: 10, priority: 1,
    });

    const rules = await request(app).get(`${API}/rules`).set(auth(user)).expect(200);
    expect(Number(rules.body[0].allocatedThisMonthKobo)).toBe(0);
  });

  it('leaves the money alone when the user has no active rules', async () => {
    const admin = await createAdmin();
    const user = await createOnboardedUser();

    await sendSalary(admin, user, 10_000_000);

    expect(await salaryBalance(admin, user)).toBe(10_000_000);
  });

  it('ignores a rule that is still a draft', async () => {
    const admin = await createAdmin();
    const user = await createOnboardedUser();
    const wallet = await createWallet(user, 'Untouched');

    // Created but deliberately not activated.
    await request(app)
      .post(`${API}/rules`)
      .set(auth(user))
      .send({
        name: 'draft', destinationType: 'WALLET', destinationId: wallet.id,
        method: 'PERCENT', percentage: 50, priority: 1,
      })
      .expect(201);

    await sendSalary(admin, user, 10_000_000);

    expect((await walletBalances(user)).Untouched).toBe(0);
    expect(await salaryBalance(admin, user)).toBe(10_000_000);
  });

  it('refuses a pay-in to a user who is not eligible', async () => {
    const admin = await createAdmin();
    const { container } = getHarness();
    const user = await createVerifiedUser(); // verified, but no KYC and no salary account

    const res = await request(app)
      .post(`${API}/admin/pay-ins`)
      .set(auth(admin))
      .set('Idempotency-Key', `ineligible-${Date.now()}`)
      .send({ userId: user.id, amountKobo: 10_000_000 })
      .expect(400);

    expect(res.body.message).toMatch(/verification|salary account/i);
    expect(await container.prisma.salaryPayment.count()).toBe(0);
  });

  it('will not let a non-admin send a pay-in', async () => {
    const user = await createOnboardedUser();

    await request(app)
      .post(`${API}/admin/pay-ins`)
      .set(auth(user))
      .set('Idempotency-Key', `forbidden-${Date.now()}`)
      .send({ userId: user.id, amountKobo: 10_000_000 })
      .expect(403);
  });
});
