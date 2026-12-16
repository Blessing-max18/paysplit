import request from 'supertest';
import { BeneficiaryCategory, WalletCategory } from '@prisma/client';
import { API, auth, createOnboardedUser, getHarness } from '../support/harness';

const { app } = getHarness();

/**
 * Guards the seam between the database, the request validators and the shapes
 * the web app consumes.
 *
 * Every bug these cover has already happened once: a validator that accepted
 * fewer categories than the database had (so "Education" failed), one that
 * accepted categories the database did not have (a 500 waiting to happen), and
 * a response field the client expected under a different name (which crashed
 * the page outright).
 */
describe('API contract', () => {
  describe('categories agree with the database enums', () => {
    it.each(Object.values(WalletCategory))('accepts the wallet category %s', async (category) => {
      const user = await createOnboardedUser();
      const res = await request(app)
        .post(`${API}/wallets`)
        .set(auth(user))
        .send({ name: `Wallet ${category}`, category })
        .expect(201);
      expect(res.body.category).toBe(category);
    });

    it.each(Object.values(BeneficiaryCategory))(
      'accepts the beneficiary category %s',
      async (category) => {
        const user = await createOnboardedUser();
        const res = await request(app)
          .post(`${API}/beneficiaries`)
          .set(auth(user))
          .send({
            name: `Recipient ${category}`,
            category,
            bankCode: '058',
            accountNumber: '0123456789',
          })
          .expect(201);
        expect(res.body.category).toBe(category);
      },
    );

    it('rejects a category the database does not have, rather than failing at the insert', async () => {
      const user = await createOnboardedUser();

      // SAVINGS is a wallet category, never a beneficiary one.
      await request(app)
        .post(`${API}/beneficiaries`)
        .set(auth(user))
        .send({ name: 'Nope', category: 'SAVINGS', bankCode: '058', accountNumber: '0123456789' })
        .expect(400);

      // FAMILY is a beneficiary category, never a wallet one.
      await request(app)
        .post(`${API}/wallets`)
        .set(auth(user))
        .send({ name: 'Nope', category: 'FAMILY' })
        .expect(400);
    });
  });

  describe('response shapes', () => {
    it('masks the beneficiary account number and never returns the full one', async () => {
      const user = await createOnboardedUser();
      await request(app)
        .post(`${API}/beneficiaries`)
        .set(auth(user))
        .send({ name: 'Family', category: 'FAMILY', bankCode: '058', accountNumber: '0123456789' })
        .expect(201);

      const list = await request(app).get(`${API}/beneficiaries`).set(auth(user)).expect(200);
      const [beneficiary] = list.body;

      expect(beneficiary).toHaveProperty('accountNumberMasked');
      expect(beneficiary.accountNumberMasked).toMatch(/^\*+\d{4}$/);

      // The client reads accountNumberMasked; anything else here means drift.
      expect(beneficiary).not.toHaveProperty('accountNumber');
      expect(beneficiary).not.toHaveProperty('accountNumberEncrypted');
      expect(JSON.stringify(beneficiary)).not.toContain('0123456789');
    });

    it('presents an embedded rule the same way the rules endpoint does', async () => {
      const user = await createOnboardedUser();
      const wallet = (
        await request(app)
          .post(`${API}/wallets`)
          .set(auth(user))
          .send({ name: 'Savings', category: 'SAVINGS' })
          .expect(201)
      ).body;

      await request(app)
        .post(`${API}/rules`)
        .set(auth(user))
        .send({
          name: 'quarter', destinationType: 'WALLET', destinationId: wallet.id,
          method: 'PERCENT', percentage: 25, priority: 1,
        })
        .expect(201);

      // A rule attached to a wallet must carry percentage, not the database's
      // percentBps — a client reading `percentage` off the raw row shows 0%.
      const [withRule] = (await request(app).get(`${API}/wallets`).set(auth(user)).expect(200)).body;
      expect(withRule.rule.percentage).toBe(25);
      expect(withRule.rule).not.toHaveProperty('percentBps');

      const [fromRules] = (await request(app).get(`${API}/rules`).set(auth(user)).expect(200)).body;
      expect(fromRules.percentage).toBe(25);
    });

    it('returns the wallet fields the client renders', async () => {
      const user = await createOnboardedUser();
      await request(app)
        .post(`${API}/wallets`)
        .set(auth(user))
        .send({ name: 'Savings', category: 'SAVINGS', targetKobo: 10_000_000 })
        .expect(201);

      const [wallet] = (await request(app).get(`${API}/wallets`).set(auth(user)).expect(200)).body;

      for (const field of ['id', 'name', 'category', 'balanceKobo', 'targetKobo', 'createdAt']) {
        expect(wallet).toHaveProperty(field);
      }
    });

    it('returns the user fields the client gates on', async () => {
      const user = await createOnboardedUser();
      const me = (await request(app).get(`${API}/auth/me`).set(auth(user)).expect(200)).body;

      for (const field of ['id', 'email', 'firstName', 'lastName', 'emailVerified', 'kycStatus', 'role']) {
        expect(me).toHaveProperty(field);
      }
      // Guards that never leaks out.
      expect(me).not.toHaveProperty('passwordHash');
    });

    it('returns the dashboard sections the client destructures', async () => {
      const user = await createOnboardedUser();
      const body = (await request(app).get(`${API}/dashboard`).set(auth(user)).expect(200)).body;

      for (const section of ['user', 'salaryAccount', 'wallets', 'beneficiaries', 'rules', 'recentExecutions']) {
        expect(body).toHaveProperty(section);
      }
      expect(Array.isArray(body.wallets)).toBe(true);
      expect(Array.isArray(body.beneficiaries)).toBe(true);
    });

    it('reports eligibility on the admin user view so the UI can explain itself', async () => {
      const { createAdmin } = await import('../support/harness');
      const admin = await createAdmin();
      const user = await createOnboardedUser();

      const body = (
        await request(app).get(`${API}/admin/users/${user.id}`).set(auth(admin)).expect(200)
      ).body;

      expect(body.payIn).toMatchObject({ eligible: true });
      expect(body.payIn).toHaveProperty('activeRules');
      expect(body.salaryAccount).toHaveProperty('availableBalanceKobo');
      expect(body.profile).not.toHaveProperty('passwordHash');
    });
  });

  describe('money is never a float', () => {
    it('keeps kobo amounts as integers through a round trip', async () => {
      const user = await createOnboardedUser();
      const res = await request(app)
        .post(`${API}/wallets`)
        .set(auth(user))
        .send({ name: 'Precise', category: 'SAVINGS', targetKobo: 333_333_333 })
        .expect(201);

      expect(Number(res.body.targetKobo)).toBe(333_333_333);
      expect(Number.isInteger(Number(res.body.targetKobo))).toBe(true);
    });

    it('refuses a fractional kobo amount', async () => {
      const user = await createOnboardedUser();
      await request(app)
        .post(`${API}/wallets`)
        .set(auth(user))
        .send({ name: 'Bad', category: 'SAVINGS', targetKobo: 100.5 })
        .expect(400);
    });
  });
});
