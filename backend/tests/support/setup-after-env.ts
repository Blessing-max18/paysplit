import { closeHarness, getHarness, resetDatabase } from './harness';

beforeEach(async () => {
  await resetDatabase();
  const { payments, email } = getHarness();
  email.reset();
  payments.virtualAccounts.clear();
  payments.payIns.clear();
  payments.transfers.clear();
  payments.unresolvableAccounts.clear();
  payments.failNextVirtualAccount = null;
  payments.failTransfers = false;
});

afterAll(async () => {
  await closeHarness();
});
