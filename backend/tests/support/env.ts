/**
 * Test environment.
 *
 * These are placeholders chosen to satisfy the shape checks in config/env.ts —
 * none of them is a real credential, and nothing in the suite reaches a live
 * service: the payment, email and KYC providers are all replaced with fakes.
 */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://paysplit:paysplit@localhost:55432/paysplit_test';

export function applyTestEnv() {
  process.env.NODE_ENV = 'test';
  process.env.SANDBOX_MODE = 'true';
  process.env.APP_URL = 'http://localhost:3000';
  process.env.DATABASE_URL = TEST_DATABASE_URL;

  process.env.JWT_ACCESS_SECRET = 'test-access-secret-not-a-real-key-0123456789';
  process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-not-a-real-key-0123456789';
  // 32 bytes as hex, as the schema requires.
  process.env.ENCRYPTION_KEY = 'a'.repeat(64);

  // Lets the admin signup page work in local testing. Not a secret: this
  // environment reaches nothing real.
  process.env.ADMIN_SETUP_KEY = 'local-setup-key';

  process.env.HEPAID_SECRET_KEY = 'hp_test_not_a_real_key';
  process.env.HEPAID_WEBHOOK_SECRET = 'whsec_test_not_a_real_secret';

  // Keep the real email providers unselected; the fake is injected anyway.
  process.env.BREVO_API_KEY = '';
  process.env.RESEND_API_KEY = '';
}
