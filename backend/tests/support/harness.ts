import type { Express } from 'express';
import request from 'supertest';
import { applyTestEnv } from './env';

applyTestEnv();

// Imported after the environment is in place: config/env validates on use and
// the Prisma client reads DATABASE_URL when it is first constructed.
import { validateEnv } from '../../src/config/env';
import { createContainer, Container } from '../../src/container';
import { createApp } from '../../src/app';
import { SandboxKycProvider } from '../../src/providers/sandbox-kyc.provider';
import { getPrisma, disconnectPrisma } from '../../src/lib/prisma';
import { FakeEmailProvider, FakePaymentProvider } from './fake-providers';

export type Harness = {
  app: Express;
  container: Container;
  payments: FakePaymentProvider;
  email: FakeEmailProvider;
};

let harness: Harness | null = null;

export function getHarness(): Harness {
  if (harness) return harness;

  validateEnv(process.env as Record<string, unknown>);

  const payments = new FakePaymentProvider();
  const email = new FakeEmailProvider();
  const container = createContainer({
    paymentProvider: payments,
    emailProvider: email,
    verificationProvider: new SandboxKycProvider(),
  });

  harness = { app: createApp(container), container, payments, email };
  return harness;
}

/** Empties every table so each test starts from a known state. */
export async function resetDatabase() {
  const prisma = getPrisma();
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename NOT LIKE '_prisma%'
  `;
  if (tables.length === 0) return;
  const list = tables.map((t) => `"public"."${t.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE;`);
}

export async function closeHarness() {
  await disconnectPrisma();
  harness = null;
}

// ---------------------------------------------------------------------------
// Flow helpers
// ---------------------------------------------------------------------------

export const API = '/api/v1';

let userCounter = 0;
export function uniqueEmail(prefix = 'user') {
  userCounter += 1;
  return `${prefix}${userCounter}.${Date.now()}@example.test`;
}

/**
 * The verification code is only ever sent by email — the database keeps a hash
 * of it. Take it from the message's idempotency key (`verify:<userId>:<code>`),
 * which is stabler than parsing the wording of the body.
 */
export function verificationCodeFor(email: string): string {
  const { email: mailbox } = getHarness();
  const message = [...mailbox.sent]
    .reverse()
    .find((m) => m.to === email && m.idempotencyKey.startsWith('verify:'));
  if (!message) throw new Error(`No verification email was sent to ${email}`);
  const code = message.idempotencyKey.split(':')[2];
  if (!code) throw new Error(`Could not read a code out of "${message.idempotencyKey}"`);
  return code;
}

export type TestUser = {
  id: string;
  email: string;
  password: string;
  accessToken: string;
  refreshToken: string;
};

/** Signs a user up and verifies their email, returning a usable session. */
export async function createVerifiedUser(
  overrides: { email?: string; firstName?: string; lastName?: string } = {},
): Promise<TestUser> {
  const { app, container } = getHarness();
  const email = overrides.email ?? uniqueEmail();
  const password = 'TestPassword123!';

  await request(app)
    .post(`${API}/auth/signup`)
    .send({
      firstName: overrides.firstName ?? 'Test',
      lastName: overrides.lastName ?? 'User',
      email,
      password,
      confirmPassword: password,
    })
    .expect(201);

  const user = await container.prisma.user.findUniqueOrThrow({ where: { email } });

  const verified = await request(app)
    .post(`${API}/auth/verify-email`)
    .send({ code: verificationCodeFor(email) })
    .expect(200);

  return {
    id: user.id,
    email,
    password,
    accessToken: verified.body.accessToken,
    refreshToken: verified.body.refreshToken,
  };
}

/** Takes a verified user all the way through KYC so they are APPROVED. */
export async function approveKyc(user: TestUser, idNumber = '22222222222') {
  const { app } = getHarness();

  // KYC refuses to start until the profile carries a country and phone, which
  // is the onboarding step the UI does before sending anyone to /kyc.
  await request(app)
    .patch(`${API}/auth/me`)
    .set('Authorization', `Bearer ${user.accessToken}`)
    .send({ country: 'NG', phone: '+2348012345678' })
    .expect(200);

  await request(app)
    .post(`${API}/kyc/identity`)
    .set('Authorization', `Bearer ${user.accessToken}`)
    .send({
      idType: 'BVN',
      idNumber,
      firstName: 'Sandbox',
      lastName: 'User',
      dateOfBirth: '1990-01-01',
    })
    .expect(200);

  await request(app)
    .post(`${API}/kyc/selfie`)
    .set('Authorization', `Bearer ${user.accessToken}`)
    .send({ idNumber, selfieImage: 'data:image/jpeg;base64,AAAA' })
    .expect(200);
}

/** A verified, KYC-approved user with a salary account: the normal starting point. */
export async function createOnboardedUser(): Promise<TestUser> {
  const user = await createVerifiedUser();
  await approveKyc(user);
  return user;
}

export async function createAdmin(): Promise<TestUser> {
  const { app, container } = getHarness();
  const user = await createVerifiedUser({ email: uniqueEmail('admin') });
  await container.prisma.user.update({ where: { id: user.id }, data: { role: 'ADMIN' } });

  // Re-login so the token carries the new role.
  const res = await request(app)
    .post(`${API}/auth/login`)
    .send({ email: user.email, password: user.password })
    .expect(200);

  return { ...user, accessToken: res.body.accessToken, refreshToken: res.body.refreshToken };
}

export function auth(user: TestUser) {
  return { Authorization: `Bearer ${user.accessToken}` };
}
