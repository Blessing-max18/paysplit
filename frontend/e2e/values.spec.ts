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

test('the rules table shows what each rule actually allocated', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/rules');
  await page.waitForLoadState('networkidle');

  // The seeded split moved 30% and 20% of ₦500,000 into wallets and ₦25,000 to
  // a recipient. A percentage rule carries no amount of its own, so this column
  // read ₦0.00 for both of them however much they had moved.
  const row = (name: string) => page.locator('tbody tr').filter({ hasText: name });
  await expect(row('30% to savings')).toContainText('₦150,000.00');
  await expect(row('20% to rent')).toContainText('₦100,000.00');
  await expect(row('Family upkeep')).toContainText('₦25,000.00');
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

test('money fields group thousands as they are typed', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/wallets/new');
  await page.waitForLoadState('networkidle');

  // Typing 1000000 and reading back 1000000 is how a wrong figure gets past
  // someone. The field shows what the number is.
  const target = page.getByLabel('Budget Target Amount (₦)');
  await target.pressSequentially('1000000');
  await expect(target).toHaveValue('1,000,000');

  await page.goto('/rules/new');
  await page.waitForLoadState('networkidle');

  // A fixed amount is grouped; a percentage never is — nobody writes 3,0%.
  const amount = page.getByLabel('Fixed amount in naira');
  await amount.pressSequentially('250000');
  await expect(amount).toHaveValue('250,000');

  // Switching the unit clears the value: ₦250,000 is not 250,000%, and the
  // number used to carry across the toggle.
  await page.getByRole('button', { name: 'Percentage (%)' }).click();
  const percent = page.getByLabel('Percentage of salary');
  await expect(percent).toHaveValue('');

  await percent.pressSequentially('30');
  await expect(percent).toHaveValue('30');
});

test('a grouped amount is still saved as the number it shows', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/wallets/new');
  await page.waitForLoadState('networkidle');

  await page.getByLabel('Wallet Name *').fill('Grouped Target');
  await page.getByLabel('Select Category').selectOption('SAVINGS');
  // Typed, not filled: fill() sets the value in one event, so the grouped
  // string never comes back through the field. Typing is where a comma would
  // reach the payload.
  await page.getByLabel('Budget Target Amount (₦)').pressSequentially('2750000');
  await page.getByRole('button', { name: 'Create Wallet' }).click();

  await page.waitForURL(/\/wallets/);
  await page.waitForLoadState('networkidle');

  // parseFloat('2,750,000') is 2, so a comma reaching the payload would have
  // stored a ₦2 target.
  await expect(page.getByText('Target: ₦2,750,000.00')).toBeVisible();
});

test('a wallet with no target says so instead of inventing one', async ({ page }) => {
  await signIn(page, user);
  await page.goto('/wallets/new');
  await page.waitForLoadState('networkidle');

  await page.getByLabel('Wallet Name *').fill('No Target Here');
  await page.getByLabel('Select Category').selectOption('OTHER');
  await page.getByRole('button', { name: 'Create Wallet' }).click();

  await page.waitForURL(/\/wallets/);
  await page.waitForLoadState('networkidle');

  // A wallet with no target used to show ₦1,500,000 — a hardcoded fallback —
  // and a progress percentage measured against it.
  await expect(page.getByText('No target set')).toBeVisible();
  expect(await page.locator('body').innerText()).not.toContain('Target: ₦1,500,000.00');
});
