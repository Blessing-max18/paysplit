import { APIRequestContext, Page } from '@playwright/test';
import { API_URL } from '../../playwright.config';

const API = `${API_URL}/api/v1`;
const PASSWORD = 'TestPassword123!';

export type SeededUser = {
  email: string;
  password: string;
  accessToken: string;
  refreshToken: string;
  id: string;
};

async function post(api: APIRequestContext, path: string, body: unknown, token?: string) {
  const res = await api.post(`${API}${path}`, {
    data: body,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'Idempotency-Key': `pw-${Date.now()}-${Math.random()}`,
    },
  });
  if (!res.ok()) {
    throw new Error(`POST ${path} -> ${res.status()} ${await res.text()}`);
  }
  return res.json();
}

/**
 * Creates a verified, KYC-approved user with wallets, a recipient, active rules
 * and a salary already split — so every page has real data to render rather
 * than an empty state that would hide most bugs.
 */
export async function seedFullAccount(api: APIRequestContext): Promise<SeededUser> {
  const email = `pw.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.test`;

  await post(api, '/auth/signup', {
    firstName: 'Sandbox', lastName: 'User', email,
    password: PASSWORD, confirmPassword: PASSWORD,
  });

  const codeRes = await api.get(`${API_URL}/test/verification-code?email=${encodeURIComponent(email)}`);
  const { code } = await codeRes.json();
  const session = await post(api, '/auth/verify-email', { code });
  const token = session.accessToken as string;

  await api.patch(`${API}/auth/me`, {
    data: { country: 'NG', phone: '+2348012345678', salaryDay: 25 },
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });

  await post(api, '/kyc/identity', {
    idType: 'BVN', idNumber: '22222222222',
    firstName: 'Sandbox', lastName: 'User', dateOfBirth: '1990-01-01',
  }, token);
  await post(api, '/kyc/selfie', {
    idNumber: '22222222222', selfieImage: 'data:image/jpeg;base64,AAAA',
  }, token);

  const savings = await post(api, '/wallets', { name: 'Personal Savings', category: 'SAVINGS', targetKobo: 50_000_000 }, token);
  const rent = await post(api, '/wallets', { name: 'Rent', category: 'RENT', targetKobo: 120_000_000 }, token);
  const recipient = await post(api, '/beneficiaries', {
    name: 'Family Support', category: 'FAMILY', bankCode: '058', accountNumber: '0123456789',
  }, token);

  const rules = [
    { name: '30% to savings', destinationType: 'WALLET', destinationId: savings.id, method: 'PERCENT', percentage: 30, priority: 1 },
    { name: '20% to rent', destinationType: 'WALLET', destinationId: rent.id, method: 'PERCENT', percentage: 20, priority: 2 },
    { name: 'Family upkeep', destinationType: 'BENEFICIARY', destinationId: recipient.id, method: 'FIXED', amountKobo: 2_500_000, priority: 3 },
  ];
  for (const rule of rules) {
    const created = await post(api, '/rules', rule, token);
    await post(api, `/rules/${created.id}/activate`, {}, token);
  }

  // Pay a salary in through the admin route, then run the confirmation job so
  // the split has actually happened by the time the pages are loaded.
  const me = await (await api.get(`${API}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })).json();
  const admin = await seedAdmin(api);

  await post(api, '/admin/pay-ins', { userId: me.id, amountKobo: 50_000_000 }, admin.accessToken);
  await runPayInJob(api);

  return { email, password: PASSWORD, id: me.id, accessToken: token, refreshToken: session.refreshToken };
}

/** A signed-up, email-verified user and nothing more. */
export async function seedVerifiedUser(api: APIRequestContext, prefix = 'plain'): Promise<SeededUser> {
  const email = `pw.${prefix}.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.test`;
  await post(api, '/auth/signup', {
    firstName: 'Plain', lastName: 'User', email,
    password: PASSWORD, confirmPassword: PASSWORD,
  });
  const { code } = await (
    await api.get(`${API_URL}/test/verification-code?email=${encodeURIComponent(email)}`)
  ).json();
  const session = await post(api, '/auth/verify-email', { code });
  const me = await (
    await api.get(`${API}/auth/me`, { headers: { Authorization: `Bearer ${session.accessToken}` } })
  ).json();

  return {
    email, password: PASSWORD, id: me.id,
    accessToken: session.accessToken, refreshToken: session.refreshToken,
  };
}

/** A verified user with the ADMIN role, for the admin section. */
export async function seedAdmin(api: APIRequestContext): Promise<SeededUser> {
  const email = `pw.admin.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.test`;
  await post(api, '/auth/signup', {
    firstName: 'Admin', lastName: 'User', email,
    password: PASSWORD, confirmPassword: PASSWORD,
  });
  const { code } = await (
    await api.get(`${API_URL}/test/verification-code?email=${encodeURIComponent(email)}`)
  ).json();
  await post(api, '/auth/verify-email', { code });
  await api.post(`${API_URL}/test/make-admin?email=${encodeURIComponent(email)}`);

  // Log in again so the token carries the role it was just given.
  const session = await post(api, '/auth/login', { email, password: PASSWORD });
  const me = await (
    await api.get(`${API}/auth/me`, { headers: { Authorization: `Bearer ${session.accessToken}` } })
  ).json();

  return {
    email, password: PASSWORD, id: me.id,
    accessToken: session.accessToken, refreshToken: session.refreshToken,
  };
}

/** Runs the job that confirms a test pay-in, instead of waiting for the cron. */
export async function runPayInJob(api: APIRequestContext) {
  await api.post(`${API_URL}/test/run-payin-job`);
}

/** Puts a session into the page the way the app stores it, skipping the login form. */
export async function signIn(page: Page, user: SeededUser) {
  await page.goto('/login');
  await page.evaluate(
    ([access, refresh]) => {
      window.localStorage.setItem(
        'paysplit-auth',
        JSON.stringify({
          state: { accessToken: access, refreshToken: refresh, user: null, isAuthenticated: true },
          version: 0,
        }),
      );
    },
    [user.accessToken, user.refreshToken],
  );
}
