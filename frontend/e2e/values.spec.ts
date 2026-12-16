import { readFileSync } from 'fs';
import { test, expect } from '@playwright/test';
import { seedFullAccount, seedVerifiedUser, signIn, SeededUser } from './support/seed';

/**
 * Checks the figures on the page, not just that it rendered.
 *
 * A page that shows ₦0.00 where ₦150,000.00 belongs renders perfectly happily,
 * so the crash tests cannot see it. Every number here is one the seeded account
 * determines exactly: a ₦500,000 salary split 30% / 20% / ₦25,000 fixed.
 */

const SALARY = 50_000_000; // ₦500,000
const SAVINGS = 15_000_000; // 30%
const RENT = 10_000_000; // 20%
const FAMILY = 2_500_000; // fixed
const ALLOCATED = SAVINGS + RENT + FAMILY;
const REMAINING = SALARY - ALLOCATED;

let user: SeededUser;

test.beforeAll(async ({ playwright }) => {
  const api = await playwright.request.newContext();
  user = await seedFullAccount(api);
  await api.dispose();
});

test('wallet balances show what was allocated', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/wallets');
  await page.waitForLoadState('networkidle');

  const body = await page.locator('body').innerText();
  expect(body).toContain('₦150,000.00'); // savings
  expect(body).toContain('₦100,000.00'); // rent
});

test('the dashboard shows the salary left after the split', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/dashboard');
  await page.waitForLoadState('networkidle');

  const body = await page.locator('body').innerText();
  // ₦225,000 remains once ₦275,000 has been allocated.
  expect(body).toContain('₦225,000.00');
  expect(REMAINING).toBe(22_500_000);
});

test('the splits list shows the amount allocated, not a blank', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/splits');
  await page.waitForLoadState('networkidle');

  const body = await page.locator('body').innerText();
  expect(body).toContain('₦275,000.00'); // allocatedKobo
  expect(body).toContain('₦500,000.00'); // baseKobo
  expect(body).not.toContain('NaN');
  expect(ALLOCATED).toBe(27_500_000);
});

test('the split breakdown lists every rule with its amount', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/splits');
  await page.waitForLoadState('networkidle');
  await page.locator('tbody tr').first().getByRole('link').click();
  // A client-side route change leaves the network idle already, so wait on the
  // URL rather than the network or the old page is what gets read.
  await page.waitForURL(/\/splits\/[0-9a-f-]+$/);
  // Wait for the content itself: the data is fetched client-side after the
  // route changes, so the network is already idle while the page is still bare.
  await expect(page.getByText('Breakdown')).toBeVisible();

  const body = await page.locator('body').innerText();
  for (const ruleName of ['30% to savings', '20% to rent', 'Family upkeep']) {
    expect(body, `the breakdown should list "${ruleName}"`).toContain(ruleName);
  }
  expect(body).toContain('₦150,000.00');
  expect(body).toContain('₦25,000.00');
});

test('rules show their percentage rather than 0%', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/rules');
  await page.waitForLoadState('networkidle');

  const body = await page.locator('body').innerText();
  expect(body).toContain('30%');
  expect(body).toContain('20%');
  expect(body).not.toMatch(/\b0%/);
});

test('a split is not shown as an unknown status', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/splits');
  await page.waitForLoadState('networkidle');

  const body = await page.locator('body').innerText();
  expect(body).toMatch(/SUCCESSFUL|PARTIALLY_COMPLETED/);
});

test('the setup wizard can be left', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/setup');
  await page.waitForLoadState('networkidle');

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/dashboard/);
});

test('a beneficiary detail page opens from the recipients tab', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/wallets');
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Beneficiary' }).click();

  await expect(page.getByText('Family Support')).toBeVisible();
  const body = await page.locator('body').innerText();
  // Masked, and the full number must never reach the browser.
  expect(body).toContain('******6789');
  expect(body).not.toContain('0123456789');
});

test('the transactions page counts what is actually there', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/transactions');
  await page.waitForLoadState('networkidle');

  // The seeded account has one salary arrival and one beneficiary payout.
  await expect(page.getByText('Showing 1–2 of 2 transactions')).toBeVisible();
  // The figure the footer used to invent, regardless of the data.
  await expect(page.getByText('2,045')).toHaveCount(0);

  await expect(page.getByText('Salary received (test)')).toBeVisible();
  await expect(page.getByText('Family Support')).toBeVisible();
  await expect(page.getByRole('cell', { name: '₦500,000.00' })).toBeVisible();
  await expect(page.getByRole('cell', { name: '-₦25,000.00' })).toBeVisible();
});

test('the statement downloads as a real CSV', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/transactions');
  await page.waitForLoadState('networkidle');

  const download = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Export Statement CSV/ }).click(),
  ]).then(([d]) => d);

  expect(download.suggestedFilename()).toMatch(/^paysplit-statement-\d{4}-\d{2}-\d{2}\.csv$/);

  const path = await download.path();
  const csv = readFileSync(path, 'utf8');
  expect(csv.split('\r\n')[0]).toContain('Amount (NGN)');
  expect(csv).toContain('"Money in"');
  expect(csv).toContain('"500000.00"');
  expect(csv).toContain('"Family Support"');
});

test('searching the transactions narrows them', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/transactions');
  await page.waitForLoadState('networkidle');

  await page.getByPlaceholder('Reference or recipient').fill('Family');
  await expect(page.getByText('Showing 1–1 of 1 transactions')).toBeVisible();
  await expect(page.getByText('Salary received (test)')).toHaveCount(0);

  await page.getByPlaceholder('Reference or recipient').fill('nothing-matches-this');
  await expect(page.getByText(/Nothing matches/)).toBeVisible();
});

test('every category the recipient form offers is one the API accepts', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/beneficiaries/new');
  await page.waitForLoadState('networkidle');

  // Three of these used to be invented by the form — SAVINGS, INVESTMENT and
  // CHARITY are not BeneficiaryCategory values, so choosing one failed with a
  // 400 only after the whole form was filled in.
  const options = await page
    .getByLabel('Select Category')
    .locator('option')
    .evaluateAll((nodes) => nodes.map((n) => (n as HTMLOptionElement).value).filter(Boolean));
  expect(options.length).toBeGreaterThan(0);

  const accepted = ['FAMILY', 'PERSONAL', 'RENT', 'UTILITIES', 'EDUCATION', 'BILLS', 'OTHER'];
  expect(options.sort()).toEqual(accepted.sort());
});

test('the settings page shows real preferences, not placeholder text', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/settings');
  await page.waitForLoadState('networkidle');

  // The Notifications card used to be four "Lorem Ipsum" rows over toggles
  // wired to nothing, under tabs for push and SMS the app does not have.
  const body = await page.locator('body').innerText();
  expect(body).not.toContain('Lorem Ipsum');
  expect(body).not.toContain('SMS Alerts');
  expect(body).not.toContain('Push Notifications');

  await expect(page.getByLabel('Salary arrivals')).toBeChecked();
  await expect(page.getByLabel('Split results')).toBeChecked();
  await expect(page.getByLabel('Payouts to recipients')).toBeChecked();
});

test('turning an email preference off is saved', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/settings');
  await page.waitForLoadState('networkidle');

  // The checkbox itself is screen-reader-only behind the drawn switch, so the
  // click goes to the label that wraps both, exactly as a person's would.
  const switchFor = (name: string) =>
    page.locator('label').filter({ has: page.getByLabel(name) });

  await switchFor('Split results').click();
  await expect(page.getByText('Notification preferences saved')).toBeVisible();

  // The real check: it survives a reload, so the server kept it.
  await page.reload();
  await page.waitForLoadState('networkidle');
  await expect(page.getByLabel('Split results')).not.toBeChecked();
  await expect(page.getByLabel('Salary arrivals')).toBeChecked();

  // Put it back: the other tests here share this account.
  await switchFor('Split results').click();
  await expect(page.getByLabel('Split results')).toBeChecked();
});

test('the password date is the account’s own, and the form really changes it', async ({
  page,
  request,
}) => {
  // Its own account: changing a password is not something to do to the user
  // every other test in this file signs in as.
  const fresh = await seedVerifiedUser(request, 'password');
  await signIn(page, fresh);
  await page.goto('/settings');
  await page.waitForLoadState('networkidle');

  // It used to read "Last updated 24.04.2024" on every account, forever.
  await expect(page.getByText('Never changed since you signed up')).toBeVisible();
  expect(await page.locator('body').innerText()).not.toContain('24.04.2024');

  await page.getByRole('button', { name: 'Change password' }).click();
  await page.getByLabel('Current password').fill(fresh.password);
  await page.getByLabel('New password', { exact: true }).fill('ChangedPassword123!');
  await page.getByLabel('Confirm new password').fill('ChangedPassword123!');
  await page.getByRole('button', { name: 'Update password' }).click();

  await expect(page.getByText(/Password changed/)).toBeVisible();

  await page.reload();
  await page.waitForLoadState('networkidle');
  await expect(page.getByText(/^Last changed /)).toBeVisible();
});
