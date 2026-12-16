import { execSync } from 'child_process';
import { TEST_DATABASE_URL } from './env';

/**
 * Applies the schema to the throwaway database once per run.
 *
 * Guards against pointing at anything real: this truncates every table between
 * tests, so it must only ever run against a disposable database.
 */
export default function globalSetup() {
  if (!/localhost|127\.0\.0\.1/.test(TEST_DATABASE_URL)) {
    throw new Error(
      `Refusing to run the test suite against a non-local database.\n` +
        `TEST_DATABASE_URL must point at localhost; got: ${TEST_DATABASE_URL.replace(/:[^:@/]+@/, ':****@')}`,
    );
  }

  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
  });
}
