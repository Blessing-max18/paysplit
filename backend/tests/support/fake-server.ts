/**
 * The API, wired to fakes, for driving the web app in a browser.
 *
 * Same services and routes as production, but the payment, email and KYC
 * providers are in-memory, so it needs no credentials and reaches no live
 * service. It is for browser tests only and is never built into dist/.
 */
import { execSync } from 'child_process';
import { applyTestEnv, TEST_DATABASE_URL } from './env';

applyTestEnv();
process.env.PORT = process.env.FAKE_API_PORT ?? '4010';

/**
 * Apply the schema before serving. The jest suite does this in its global
 * setup, but this server is also started on its own — by Playwright and by
 * hand — and a freshly created container has no tables at all.
 */
if (!/localhost|127\.0\.0\.1/.test(TEST_DATABASE_URL)) {
  throw new Error('Refusing to start the fake API against a non-local database.');
}
execSync('npx prisma migrate deploy', {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
});

import { validateEnv } from '../../src/config/env';
import { createContainer } from '../../src/container';
import { createApp } from '../../src/app';
import { SandboxKycProvider } from '../../src/providers/sandbox-kyc.provider';
import { FakeEmailProvider, FakePaymentProvider } from './fake-providers';

validateEnv(process.env as Record<string, unknown>);

const payments = new FakePaymentProvider();
const email = new FakeEmailProvider();
const container = createContainer({
  paymentProvider: payments,
  emailProvider: email,
  verificationProvider: new SandboxKycProvider(),
});

const app = createApp(container);

/**
 * Test-only: hands back the verification code that was "emailed", so a browser
 * test can complete signup. Exists only on this server, never in production.
 */
app.get('/test/verification-code', (req, res) => {
  const to = String(req.query.email ?? '').toLowerCase();
  const message = [...email.sent]
    .reverse()
    .find((m) => m.to.toLowerCase() === to && m.idempotencyKey.startsWith('verify:'));
  if (!message) {
    res.status(404).json({ error: `No verification email for ${to}` });
    return;
  }
  res.json({ code: message.idempotencyKey.split(':')[2] });
});

/** Test-only: promotes a user to admin without a separate seeding step. */
app.post('/test/make-admin', async (req, res) => {
  const email = String(req.query.email ?? '').toLowerCase();
  const user = await container.prisma.user.findUnique({ where: { email } });
  if (!user) {
    res.status(404).json({ error: `No user ${email}` });
    return;
  }
  await container.prisma.user.update({ where: { id: user.id }, data: { role: 'ADMIN' } });
  res.json({ ok: true });
});

/**
 * Test-only: demotes every admin, so the one-time administrator signup can be
 * exercised in a database that already has one.
 */
app.post('/test/clear-admins', async (_req, res) => {
  await container.prisma.user.updateMany({ where: { role: 'ADMIN' }, data: { role: 'USER' } });
  res.json({ ok: true });
});

/** Test-only: runs the job that confirms a test pay-in, instead of waiting for cron. */
app.post('/test/run-payin-job', async (_req, res) => {
  const { JobsRunner } = await import('../../src/jobs');
  await new JobsRunner(container).confirmTestPayIns(0);
  res.json({ ok: true });
});

const port = Number(process.env.PORT);
app.listen(port, () => {
  console.log(`Fake PaySplit API listening on ${port}`);
});
