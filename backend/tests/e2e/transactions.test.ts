import request from 'supertest';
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

async function sendSalary(admin: TestUser, user: TestUser, amountKobo: number) {
  await request(app)
    .post(`${API}/admin/pay-ins`)
    .set(auth(admin))
    .set('Idempotency-Key', `pay-${Date.now()}-${Math.random()}`)
    .send({ userId: user.id, amountKobo })
    .expect(201);

  const { JobsRunner } = await import('../../src/jobs');
  await new JobsRunner(getHarness().container).confirmTestPayIns(0);
}

/** A user with one salary arrival and one payout to a named recipient. */
async function userWithHistory(name = 'Family Support') {
  const user = await createOnboardedUser();
  const admin = await createAdmin();

  const beneficiary = await request(app)
    .post(`${API}/beneficiaries`)
    .set(auth(user))
    .send({ name, category: 'FAMILY', bankCode: '058', accountNumber: '0123456789' })
    .expect(201);

  const rule = await request(app)
    .post(`${API}/rules`)
    .set(auth(user))
    .send({
      name: 'Upkeep', destinationType: 'BENEFICIARY', destinationId: beneficiary.body.id,
      method: 'FIXED', amountKobo: 2_500_000, priority: 1,
    })
    .expect(201);
  await request(app).post(`${API}/rules/${rule.body.id}/activate`).set(auth(user)).expect(200);

  await sendSalary(admin, user, 50_000_000);
  return { user, admin, beneficiary: beneficiary.body };
}

describe('the transactions feed', () => {
  it('merges salary arrivals and payouts, newest first', async () => {
    const { user } = await userWithHistory();

    const res = await request(app).get(`${API}/transactions`).set(auth(user)).expect(200);

    expect(res.body.total).toBe(2);
    expect(res.body.items).toHaveLength(2);

    const directions = res.body.items.map((t: { direction: string }) => t.direction);
    expect(directions).toContain('CREDIT');
    expect(directions).toContain('DEBIT');

    const credit = res.body.items.find((t: { direction: string }) => t.direction === 'CREDIT');
    expect(credit.amountKobo).toBe(50_000_000);
    expect(credit.category).toBe('Salary');

    const debit = res.body.items.find((t: { direction: string }) => t.direction === 'DEBIT');
    expect(debit.description).toBe('Family Support');
    expect(debit.amountKobo).toBe(2_500_000);

    // Newest first, so the payout (made after the salary landed) leads.
    const dates = res.body.items.map((t: { createdAt: string }) => Date.parse(t.createdAt));
    expect(dates[0]).toBeGreaterThanOrEqual(dates[1]);
  });

  it('reports a total that counts everything, not just this page', async () => {
    const { user } = await userWithHistory();

    const res = await request(app)
      .get(`${API}/transactions?take=1&page=1`)
      .set(auth(user))
      .expect(200);

    expect(res.body.items).toHaveLength(1);
    expect(res.body.total).toBe(2);
    expect(res.body.pageSize).toBe(1);
  });

  it('pages without repeating or dropping a row', async () => {
    const { user } = await userWithHistory();

    const first = await request(app).get(`${API}/transactions?take=1&page=1`).set(auth(user)).expect(200);
    const second = await request(app).get(`${API}/transactions?take=1&page=2`).set(auth(user)).expect(200);
    const third = await request(app).get(`${API}/transactions?take=1&page=3`).set(auth(user)).expect(200);

    expect(first.body.items[0].id).not.toBe(second.body.items[0].id);
    expect(third.body.items).toHaveLength(0);
    expect(second.body.page).toBe(2);
  });

  it('searches by recipient name', async () => {
    const { user } = await userWithHistory('Landlord Payments');

    const match = await request(app)
      .get(`${API}/transactions?q=landlord`)
      .set(auth(user))
      .expect(200);
    expect(match.body.total).toBe(1);
    expect(match.body.items[0].description).toBe('Landlord Payments');

    const miss = await request(app)
      .get(`${API}/transactions?q=nobody-by-that-name`)
      .set(auth(user))
      .expect(200);
    expect(miss.body.total).toBe(0);
    expect(miss.body.items).toEqual([]);
  });

  it('shows one user nothing of another', async () => {
    const { user } = await userWithHistory();
    const stranger = await createVerifiedUser();

    const res = await request(app).get(`${API}/transactions`).set(auth(stranger)).expect(200);
    expect(res.body.total).toBe(0);

    const mine = await request(app).get(`${API}/transactions`).set(auth(user)).expect(200);
    expect(mine.body.total).toBe(2);
  });

  it('needs a session', async () => {
    await request(app).get(`${API}/transactions`).expect(401);
    await request(app).get(`${API}/transactions/statements`).expect(401);
  });
});

describe('the CSV statement', () => {
  it('downloads as a CSV file with a row per transaction', async () => {
    const { user } = await userWithHistory();

    const res = await request(app)
      .get(`${API}/transactions/statements`)
      .set(auth(user))
      .expect(200);

    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.headers['content-disposition']).toMatch(/attachment; filename="paysplit-statement-.*\.csv"/);

    const lines = res.text.trim().split('\r\n');
    expect(lines[0]).toBe(
      '"Date","Reference","Description","Category","Direction","Amount (NGN)","Status"',
    );
    expect(lines).toHaveLength(3);

    // Amounts are naira in the file, not the kobo the API speaks.
    expect(res.text).toContain('"500000.00"');
    expect(res.text).toContain('"25000.00"');
    expect(res.text).toContain('"Money in"');
    expect(res.text).toContain('"Money out"');
  });

  it('defuses a recipient name a spreadsheet would run as a formula', async () => {
    const { user } = await userWithHistory('=1+1');

    const res = await request(app)
      .get(`${API}/transactions/statements`)
      .set(auth(user))
      .expect(200);

    expect(res.text).toContain(`"'=1+1"`);
    expect(res.text).not.toContain('"=1+1"');
  });
});

describe('removing a recipient', () => {
  it('refuses while a split rule still sends money there', async () => {
    const { user, beneficiary } = await userWithHistory('Landlord');

    const refused = await request(app)
      .delete(`${API}/beneficiaries/${beneficiary.id}`)
      .set(auth(user))
      .expect(409);
    expect(refused.body.message).toMatch(/split rule/i);

    // The rule must still be there — it used to be deleted silently, which
    // stopped the next salary paying someone with no trace of why.
    const rules = await request(app).get(`${API}/rules`).set(auth(user)).expect(200);
    expect(rules.body).toHaveLength(1);

    const stillThere = await request(app).get(`${API}/beneficiaries`).set(auth(user)).expect(200);
    expect(stillThere.body).toHaveLength(1);
  });

  it('removes it once its rules are gone, keeping the payout history', async () => {
    const { user, beneficiary } = await userWithHistory('Landlord');

    const rules = await request(app).get(`${API}/rules`).set(auth(user)).expect(200);
    await request(app).delete(`${API}/rules/${rules.body[0].id}`).set(auth(user)).expect(204);

    await request(app)
      .delete(`${API}/beneficiaries/${beneficiary.id}`)
      .set(auth(user))
      .expect(204);

    const remaining = await request(app).get(`${API}/beneficiaries`).set(auth(user)).expect(200);
    expect(remaining.body).toHaveLength(0);

    // The transfer that already went out is still on the statement.
    const feed = await request(app).get(`${API}/transactions`).set(auth(user)).expect(200);
    expect(feed.body.total).toBe(2);
  });
});

describe('what the admin can see about a test salary', () => {
  it('reports the pay-in status, not just that it was submitted', async () => {
    const user = await createOnboardedUser();
    const admin = await createAdmin();

    await request(app)
      .post(`${API}/admin/pay-ins`)
      .set(auth(admin))
      .set('Idempotency-Key', `pay-${Date.now()}-${Math.random()}`)
      .send({ userId: user.id, amountKobo: 10_000_000 })
      .expect(201);

    const sent = await request(app).get(`${API}/admin/users/${user.id}`).set(auth(admin)).expect(200);
    expect(sent.body.payIn.recent).toHaveLength(1);
    expect(sent.body.payIn.recent[0].status).toBe('CONFIRMED');
    expect(sent.body.payIn.recent[0].note).toMatch(/split has run/i);
  });

  it('still explains a pay-in that never confirmed', async () => {
    const user = await createOnboardedUser();
    const admin = await createAdmin();

    // Nothing creates these any more, but deployed databases hold pay-ins from
    // when a test salary waited on the provider. The panel has to account for
    // them rather than show a bare status word.
    const { container } = getHarness();
    await container.prisma.adminPayIn.create({
      data: {
        adminId: admin.id, userId: user.id, amountKobo: 10_000_000n,
        idempotencyKey: `legacy-${Date.now()}`, status: 'REQUESTED',
      },
    });
    await container.prisma.adminPayIn.create({
      data: {
        adminId: admin.id, userId: user.id, amountKobo: 10_000_000n,
        idempotencyKey: `legacy-failed-${Date.now()}`, status: 'FAILED',
        reason: 'The provider did not confirm the payment within an hour',
      },
    });

    const res = await request(app).get(`${API}/admin/users/${user.id}`).set(auth(admin)).expect(200);
    const notes = res.body.payIn.recent.map((p: { status: string; note: string }) => [p.status, p.note]);
    expect(notes).toContainEqual(['REQUESTED', expect.stringMatching(/waiting for the provider/i)]);
    expect(notes).toContainEqual(['FAILED', expect.stringMatching(/did not confirm/i)]);
  });
});
