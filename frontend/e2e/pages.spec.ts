import { test, expect, Page } from '@playwright/test';
import { seedFullAccount, signIn, SeededUser } from './support/seed';

/**
 * Loads every page a signed-in user can reach and fails on anything that did
 * not render: a React error boundary, a page-level crash, or an uncaught
 * exception in the console.
 *
 * This is the layer that catches a page falling over — the kind of fault a type
 * check cannot see, because the code compiles and then throws at runtime.
 */

const PAGES = [
  '/dashboard',
  '/wallets',
  '/beneficiaries',
  '/rules',
  '/splits',
  '/transactions',
  '/analytics',
  '/settings',
  '/kyc',
  '/setup',
];

let user: SeededUser;

test.beforeAll(async ({ playwright }) => {
  const api = await playwright.request.newContext();
  user = await seedFullAccount(api);
  await api.dispose();
});

/** Collects anything that indicates the page did not render properly. */
function watchForFailures(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (err) => problems.push(`uncaught: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    // Next.js dev noise that does not indicate a broken page.
    if (/Download the React DevTools|Fast Refresh|favicon/i.test(text)) return;
    problems.push(`console: ${text}`);
  });
  return problems;
}

async function assertRendered(page: Page, path: string, problems: string[]) {
  // Next.js renders this when a client component throws.
  await expect(page.getByText("This page couldn't load")).toHaveCount(0);
  await expect(page.getByText('Application error')).toHaveCount(0);

  const body = (await page.locator('body').innerText()).trim();
  expect(body.length, `${path} rendered an empty page`).toBeGreaterThan(0);
  expect(problems, `${path} reported errors`).toEqual([]);
}

for (const path of PAGES) {
  test(`${path} renders`, async ({ page }) => {
    const problems = watchForFailures(page);
    await signIn(page, user);
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await assertRendered(page, path, problems);
  });
}

test('the wallets page shows both tabs without crashing', async ({ page }) => {
  const problems = watchForFailures(page);
  await signIn(page, user);
  await page.goto('/wallets');
  await page.waitForLoadState('networkidle');

  await expect(page.getByText('Personal Savings')).toBeVisible();

  await page.getByRole('button', { name: 'Beneficiary' }).click();
  await page.waitForLoadState('networkidle');

  await expect(page.getByText('Family Support')).toBeVisible();
  await assertRendered(page, '/wallets (beneficiary tab)', problems);
});

test('a split shows its per-rule breakdown', async ({ page }) => {
  const problems = watchForFailures(page);
  await signIn(page, user);
  await page.goto('/splits');
  await page.waitForLoadState('networkidle');

  // The seeded salary ran three rules, so there is a split to open.
  await page.locator('tbody tr').first().getByRole('link').click();
  await page.waitForURL(/\/splits\/[0-9a-f-]+$/);
  await expect(page.getByText('Breakdown')).toBeVisible();

  await assertRendered(page, '/splits/[id]', problems);
});

test('an already signed-in session survives a fresh page load', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/dashboard');
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveURL(/\/dashboard/);

  // A second load is what a new tab does: read the stored session, stay in.
  await page.goto('/wallets');
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveURL(/\/wallets/);
});

test('signed-out visitors are sent to login', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login/);
});

test('a wrong password is reported on the form, not treated as an expired session', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill('WrongPassword123!');
  await page.getByRole('button', { name: 'Confirm' }).click();

  // A 401 here means "those credentials are wrong", so the page must stay put
  // and say so rather than run the session-expiry path and reload.
  await expect(page.getByText(/email or password/i)).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByLabel('Email')).toHaveValue(user.email);
});
