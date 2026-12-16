import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  SANDBOX_MODE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  APP_URL: z.string().url(),
  DATABASE_URL: z.string().startsWith('postgres'),

  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  ENCRYPTION_KEY: z.string().length(64),

  HEPAID_SECRET_KEY: z.string().startsWith('hp_'),
  HEPAID_BASE_URL: z.string().url().default('https://hepaid-be-dev-14573850302.europe-west1.run.app/v1'),
  HEPAID_WEBHOOK_SECRET: z.string().startsWith('whsec_'),

  DOJAH_APP_ID: z.string().default(''),
  DOJAH_SECRET_KEY: z.string().default(''),
  DOJAH_BASE_URL: z.string().url().default('https://sandbox.dojah.io'),

  RESEND_API_KEY: z.string().default(''),
  BREVO_API_KEY: z.string().default(''),

  SMTP_HOST: z.string().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  EMAIL_FROM: z.string().default('onboarding@resend.dev'),
  EMAIL_FROM_NAME: z.string().min(1).default('PaySplit'),

  /**
   * Enables the one-off administrator signup at /auth/admin-signup. Left empty
   * the endpoint is disabled outright, so an unset deployment cannot have an
   * admin account claimed by whoever finds the page.
   */
  ADMIN_SETUP_KEY: z.string().default(''),

  /**
   * A starting administrator, created at boot when the database has none.
   *
   * Both must be set for anything to happen, and neither is ever written down
   * here: a password committed to the repository is a password everyone who
   * can read the repository has. Set them where the deployment keeps its other
   * secrets, and change the password after the first sign-in.
   */
  ADMIN_EMAIL: z.string().default(''),
  ADMIN_PASSWORD: z.string().default(''),

  KYC_MIN_FACE_MATCH: z.coerce.number().default(90),
  KYC_MIN_LIVENESS: z.coerce.number().default(80),

  LIMIT_PER_TRANSFER_KOBO: z.coerce.bigint().default(100_000_000n),
  LIMIT_DAILY_PAYOUT_KOBO: z.coerce.bigint().default(500_000_000n),
});

export type Env = z.infer<typeof envSchema>;

let _env: Env;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const problems = result.error.issues.map(
      (i) => `${i.path.join('.')}: ${i.message}`,
    );
    throw new Error(`Invalid environment:\n${problems.join('\n')}`);
  }
  _env = result.data;
  return _env;
}

export function getEnv(): Env {
  if (!_env) throw new Error('Call validateEnv() before getEnv()');
  return _env;
}
