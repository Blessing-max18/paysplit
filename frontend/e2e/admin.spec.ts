import { test, expect, Page } from '@playwright/test';
import {
  seedAdmin, seedFullAccount, seedVerifiedUser, signIn, runPayInJob, SeededUser,
} from './support/seed';
import { API_URL } from '../playwright.config';

// Matches backend/tests/support/env.ts.
const SETUP_KEY = 'local-setup-key';
const SETUP_PASSWORD = 'TestPassword123!';

/**
 * The admin side, driven through the browser: the real login form, the guard
 * that keeps non-admins out, the three admin pages, and a test salary sent
 * from the UI all the way through to the split appearing on the user.
 */

let admin: SeededUser;
let employee: SeededUser;

test.beforeAll(async ({ playwright }) => {
  const api = await playwright.request.newContext();
  // The employee is seeded first and carries wallets, rules and a past salary,
  // so the admin pages have something real to render.
  employee = await seedFullAccount(api);
  admin = await seedAdmin(api);
  await api.dispose();
});

function watchForFailures(page: Page) {
  const problems: string[] = [];
  page.on('pageerror', (err) => problems.push(`uncaught: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (/Download the React DevTools|Fast Refresh|favicon/i.test(text)) return;
    problems.push(`console: ${text}`);
  });
  return problems;
}

async function assertRendered(page: Page, path: string, problems: string[]) {
  await expect(page.getByText("This page couldn't load")).toHaveCount(0);
  await expect(page.getByText('Application error')).toHaveCount(0);
  const body = (await page.locator('body').innerText()).trim();
  expect(body.length, `${path} rendered an empty page`).toBeGreaterThan(0);
  expect(problems, `${path} reported errors`).toEqual([]);
}

async function fillSignup(page: Page, email: string, setupKey = SETUP_KEY) {
  await page.getByLabel('First name').fill('Owner');
  await page.getByLabel('Last name').fill('Admin');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(SETUP_PASSWORD);
  await page.getByLabel('Confirm password').fill(SETUP_PASSWORD);
  await page.getByLabel('Setup key').fill(setupKey);
  await page.getByRole('button', { name: 'Create administrator' }).click();
}

async function submitAdminLogin(page: Page, email: string, password: string) {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: 'Confirm' }).click();
}

test('the one-time signup refuses once an administrator exists', async ({ page }) => {
  // beforeAll already created one, so the page must turn this away.
  await page.goto('/admin/signup');
  await fillSignup(page, `pw.ui.admin.${Date.now()}@example.test`);

  await expect(page.getByText(/already exists/i)).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/signup/);
});

test('the first administrator can be created from the UI', async ({ page, playwright }) => {
  const api = await playwright.request.newContext();
  await api.post(`${API_URL}/test/clear-admins`);

  const problems = watchForFailures(page);
  const email = `pw.ui.admin.${Date.now()}@example.test`;
  await page.goto('/admin/signup');
  await fillSignup(page, email);
  await expect(page.getByText('Administrator created')).toBeVisible();

  // Created verified, so it signs straight in with no code to fetch.
  await submitAdminLogin(page, email, SETUP_PASSWORD);
  await page.waitForURL(/\/admin\/overview/);
  await expect(page.getByText('Total Users')).toBeVisible();
  await assertRendered(page, '/admin/signup', problems);

  // Put the suite's own admin back for the tests that follow.
  await api.post(`${API_URL}/test/make-admin?email=${encodeURIComponent(admin.email)}`);
  await api.dispose();
});

test('the setup key is required', async ({ page, playwright }) => {
  const api = await playwright.request.newContext();
  await api.post(`${API_URL}/test/clear-admins`);

  await page.goto('/admin/signup');
  await fillSignup(page, `pw.ui.admin.${Date.now()}@example.test`, 'not-the-key');
  await expect(page.getByText(/setup key is not correct/i)).toBeVisible();

  await api.post(`${API_URL}/test/make-admin?email=${encodeURIComponent(admin.email)}`);
  await api.dispose();
});

test('an admin grants another admin access from settings', async ({ page, playwright }) => {
  const problems = watchForFailures(page);
  const api = await playwright.request.newContext();
  const colleague = await seedVerifiedUser(api);
  await api.dispose();

  await signIn(page, admin);
  await page.goto('/admin/settings');
  await page.waitForLoadState('networkidle');

  await expect(page.getByText('Administrators')).toBeVisible();
  await page.getByPlaceholder('colleague@company.com').fill(colleague.email);
  await page.getByRole('button', { name: 'Grant' }).click();

  await expect(page.getByText(colleague.email)).toBeVisible();
  await assertRendered(page, '/admin/settings', problems);

  // The grant is real, not just a row in a list: they can sign in as an admin.
  await signIn(page, colleague);
  await page.goto('/admin/overview');
  await expect(page.getByText('Total Users')).toBeVisible();
});

test('an admin signs in through the admin login form', async ({ page }) => {
  const problems = watchForFailures(page);
  await submitAdminLogin(page, admin.email, admin.password);

  await page.waitForURL(/\/admin\/overview/);
  await expect(page.getByText('Total Users')).toBeVisible();
  await assertRendered(page, '/admin/overview (after login)', problems);
});

test('a non-admin is refused at the admin login', async ({ page }) => {
  await submitAdminLogin(page, employee.email, employee.password);

  await expect(page.getByText('This account does not have admin access.')).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/login/);
});

test('wrong credentials are reported, not swallowed', async ({ page }) => {
  await submitAdminLogin(page, admin.email, 'WrongPassword123!');

  await expect(page.getByText(/email or password/i)).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/login/);
});

test('signed-out visitors cannot reach the admin area', async ({ page }) => {
  await page.goto('/admin/overview');
  await expect(page).toHaveURL(/\/admin\/login/);
});

test('a signed-in non-admin is sent out of the admin area', async ({ page }) => {
  await signIn(page, employee);
  await page.goto('/admin/users');
  await expect(page).toHaveURL(/\/dashboard/);
});

test('the overview shows the seeded user and their salary payment', async ({ page }) => {
  const problems = watchForFailures(page);
  await signIn(page, admin);
  await page.goto('/admin/overview');
  await page.waitForLoadState('networkidle');

  await expect(page.getByText(employee.email).first()).toBeVisible();
  // seedFullAccount pays in ₦500,000, so the payments table is not empty.
  await expect(page.getByText('No payments yet')).toHaveCount(0);
  await assertRendered(page, '/admin/overview', problems);
});

test('the users list shows the seeded employee', async ({ page }) => {
  const problems = watchForFailures(page);
  await signIn(page, admin);
  await page.goto('/admin/users');
  await page.waitForLoadState('networkidle');

  await expect(page.getByText(employee.email)).toBeVisible();
  await expect(page.getByText('Provisioned', { exact: true }).first()).toBeVisible();
  await assertRendered(page, '/admin/users', problems);
});

test('the user detail page shows their wallets, rules and recipients', async ({ page }) => {
  const problems = watchForFailures(page);
  await signIn(page, admin);
  await page.goto(`/admin/users/${employee.id}`);
  await page.waitForLoadState('networkidle');

  await expect(page.getByRole('heading', { name: 'Sandbox User' })).toBeVisible();
  await expect(page.getByText('Send Test Salary')).toBeVisible();

  await page.getByRole('button', { name: 'Split' }).click();
  // The embedded rules must carry a real percentage, not the raw basis points
  // and not a 0% placeholder.
  await expect(page.getByText('30% to savings')).toBeVisible();
  await expect(page.getByRole('cell', { name: '30%', exact: true })).toHaveCount(2);

  await page.getByRole('button', { name: 'Wallets' }).click();
  await expect(page.getByText('Personal Savings')).toBeVisible();

  await page.getByRole('button', { name: 'Beneficiary' }).click();
  await expect(page.getByText('Family Support')).toBeVisible();
  // The full account number is encrypted at rest and must never reach the admin UI.
  await expect(page.getByText('0123456789')).toHaveCount(0);
  await expect(page.getByText('******6789')).toBeVisible();

  await assertRendered(page, '/admin/users/[id]', problems);
});

test('an admin sends a test salary and the split runs', async ({ page, playwright }) => {
  const problems = watchForFailures(page);
  await signIn(page, admin);
  await page.goto(`/admin/users/${employee.id}`);
  await page.waitForLoadState('networkidle');

  // The seeded employee is KYC-approved with a salary account, so the panel
  // must offer the control rather than a reason it cannot.
  await expect(page.getByText('3 active rules will run on arrival.')).toBeVisible();

  await page.getByLabel('Amount (₦)').fill('200000');
  await page.getByRole('button', { name: 'Send' }).click();

  await expect(page.getByText(/₦200,000.00 submitted/)).toBeVisible();
  // Submitted is not arrived: the panel must show the pay-in still awaiting
  // the provider rather than implying the money has landed.
  await expect(page.getByText('Awaiting provider')).toBeVisible();

  // The provider confirms out of band; run that job instead of waiting on cron.
  const api = await playwright.request.newContext();
  await runPayInJob(api);
  await api.dispose();

  await page.reload();
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('cell', { name: '₦200,000.00' })).toBeVisible();
  // And once confirmed it says so, instead of leaving the admin guessing.
  await expect(page.getByText('CONFIRMED').first()).toBeVisible();
  await assertRendered(page, 'send test salary', problems);
});

test('the sent salary reaches the employee as a split', async ({ page }) => {
  await signIn(page, employee);
  await page.goto('/splits');
  await page.waitForLoadState('networkidle');

  // Two salaries have now landed: the seeded ₦500,000 and the ₦200,000 above.
  await expect(page.getByText('₦200,000.00').first()).toBeVisible();
  // 30% of ₦200,000 went to savings on top of the ₦150,000 from the first salary.
  await page.goto('/wallets');
  await page.waitForLoadState('networkidle');
  await expect(page.getByText('₦210,000.00')).toBeVisible();
});
