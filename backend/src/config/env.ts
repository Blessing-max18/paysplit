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

  FLW_SECRET_KEY: z.string().min(10),
  FLW_SECRET_HASH: z.string().min(10),

  DOJAH_APP_ID: z.string().min(5),
  DOJAH_SECRET_KEY: z.string().min(5),
  DOJAH_BASE_URL: z.string().url(),

  BREVO_API_KEY: z.string().startsWith('xkeysib-'),
  EMAIL_FROM: z.string().email(),
  EMAIL_FROM_NAME: z.string().min(1).default('PaySplit'),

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
