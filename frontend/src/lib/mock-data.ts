import type {
  User, AuthResponse, SalaryAccount, Wallet, Beneficiary,
  SplitRule, SplitExecution, DashboardData,
  KycStatus, Bank, Notification, PaginatedResponse,
} from '@/types/api';

type Transaction = any;

export const mockUser = {
  id: 'usr_001',
  email: 'paul@example.com',
  firstName: 'Paul',
  lastName: 'Clarke',
  phone: '+2348012345678',
  country: 'NG',
  salaryDay: 25,
  kycStatus: 'approved',
  profileComplete: true,
  createdAt: '2025-06-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
};

export const mockAuthResponse: AuthResponse = {
  accessToken: 'mock-access-token-xyz',
  refreshToken: 'mock-refresh-token-xyz',
  tokenType: 'Bearer',
  expiresIn: 900,
};

export const mockSalaryAccount: SalaryAccount = {
  id: 'acc_001',
  userId: 'user_001',
  provider: 'hepaid',
  providerRef: 'va-user_001',
  accountNumber: '1029384756',
  accountName: 'Test User PaySplit',
  bankName: 'Providus Bank / PaySplit',
  availableBalanceKobo: 85000000,
  createdAt: '2025-06-15T10:00:00Z',
};

export const mockWallets: any[] = [
  {
    id: 'wal_001', name: 'Day Trip Fund', category: 'Savings',
    balanceKobo: 22000000, targetKobo: 50000000, description: 'Weekend getaway savings',
    accentColor: '#34C759', createdAt: '2025-08-01T10:00:00Z', updatedAt: '2026-11-25T10:00:00Z',
  },
  {
    id: 'wal_002', name: 'Emergency Buffer', category: 'Emergency',
    balanceKobo: 22000000, targetKobo: 30000000, description: 'Rainy day fund',
    accentColor: '#FF9538', createdAt: '2025-08-01T10:00:00Z', updatedAt: '2026-11-25T10:00:00Z',
  },
  {
    id: 'wal_003', name: 'Wealth Pocket', category: 'Investment',
    balanceKobo: 22000000, targetKobo: 100000000, description: 'Long term wealth building',
    accentColor: '#33A7F5', createdAt: '2025-09-01T10:00:00Z', updatedAt: '2026-11-25T10:00:00Z',
  },
];

export const mockBeneficiaries: Beneficiary[] = [
  {
    id: 'ben_001', name: 'Funke Adebayo', category: 'FAMILY',
    bankCode: '058', bankName: 'Zenith Bank PLC', accountNumberMasked: '******5432',
    accountName: 'Funke Adebayo', narration: 'Monthly family support',
    rule: null,
    createdAt: '2025-09-01T10:00:00Z',
  },
  {
    id: 'ben_002', name: 'Glory Adebayo', category: 'FAMILY',
    bankCode: '058', bankName: 'Zenith Bank PLC', accountNumberMasked: '******5433',
    accountName: 'Glory Adebayo', narration: '',
    rule: null,
    createdAt: '2025-10-01T10:00:00Z',
  },
  {
    id: 'ben_003', name: 'Mrs. Folashade Akinkuotu', category: 'OTHER',
    bankCode: '011', bankName: 'First Bank PLC', accountNumberMasked: '******5678',
    accountName: 'Folashade Akinkuotu', narration: 'Food vendor payment',
    rule: null,
    createdAt: '2025-10-15T10:00:00Z',
  },
];

export const mockBanks: Bank[] = [
  { code: '058', name: 'Zenith Bank' },
  { code: '011', name: 'First Bank' },
  { code: '033', name: 'United Bank for Africa' },
  { code: '044', name: 'Access Bank' },
  { code: '057', name: 'Stanbic IBTC Bank' },
  { code: '032', name: 'Union Bank' },
  { code: '035', name: 'Wema Bank' },
  { code: '221', name: 'Providus Bank' },
  { code: '050', name: 'Ecobank Nigeria' },
  { code: '070', name: 'Fidelity Bank' },
];

export const mockRules: any[] = [
  {
    id: 'rul_001', name: "Mother's Monthly Allowance", walletId: undefined,
    beneficiaryId: 'ben_001', wallet: undefined, beneficiary: mockBeneficiaries[0],
    method: 'fixed', amountKobo: 5000000, percentBps: undefined, priority: 1,
    status: 'active', createdAt: '2025-11-21T12:00:00Z', updatedAt: '2026-11-21T12:00:00Z',
  },
  {
    id: 'rul_002', name: 'Freelance Tax Allocation', walletId: 'wal_002',
    beneficiaryId: undefined, wallet: mockWallets[1], beneficiary: undefined,
    method: 'percentage', amountKobo: undefined, percentBps: 1500, priority: 2,
    status: 'active', createdAt: '2025-11-21T12:00:00Z', updatedAt: '2026-11-21T12:00:00Z',
  },
  {
    id: 'rul_003', name: 'Emergency Fund', walletId: 'wal_002',
    beneficiaryId: undefined, wallet: mockWallets[1], beneficiary: undefined,
    method: 'percentage', amountKobo: undefined, percentBps: 1000, priority: 3,
    status: 'active', createdAt: '2025-11-21T12:00:00Z', updatedAt: '2026-11-21T12:00:00Z',
  },
];

const txTypes = ['credit', 'debit'] as const;
const txStatuses = ['success', 'pending'] as const;
const destinations = ['Day Trip Fund Wallet', 'Transfer to Funke Adebayo', 'Transfer to Glory Adebayo', 'Emergency Buffer Wallet', 'Transfer from Talent Nation'];
const categories = ['Savings', 'Food & Drinks', 'Family Support', 'Emergency', 'Salary'];

export const mockTransactions: Transaction[] = Array.from({ length: 20 }, (_, i) => ({
  id: `txn_${String(i + 1).padStart(3, '0')}`,
  reference: `PAY-20261025-${String(8901 + i)}`,
  type: i % 5 === 4 ? 'credit' : 'debit',
  amountKobo: [15000000, 5000000, 4500000, 15000000, 85000000][i % 5],
  status: i % 7 === 0 ? 'pending' : 'success' as any,
  source: i % 5 === 4 ? 'Talent Nation' : 'Salary Account',
  destination: destinations[i % 5],
  category: categories[i % 5],
  createdAt: new Date(2026, 10, 21, 12, 0, 0, -(i * 86400000)).toISOString(),
}));

export const mockSplitExecution: any = {
  id: 'spl_001',
  salaryAmountKobo: 85000000,
  totalAllocatedKobo: 61250000,
  remainingKobo: 23750000,
  status: 'completed',
  items: [
    { ruleId: 'rul_001', ruleName: "Mother's Monthly Allowance", requestedKobo: 5000000, actualKobo: 5000000, status: 'success', destinationType: 'beneficiary', destinationName: 'Funke Adebayo' },
    { ruleId: 'rul_002', ruleName: 'Freelance Tax Allocation', requestedKobo: 12750000, actualKobo: 12750000, status: 'success', destinationType: 'wallet', destinationName: 'Tax & Compliance Reserve' },
    { ruleId: 'rul_003', ruleName: 'Emergency Fund', requestedKobo: 8500000, actualKobo: 8500000, status: 'success', destinationType: 'wallet', destinationName: 'Emergency Buffer' },
  ],
  createdAt: '2026-11-25T08:00:00Z',
};

export const mockDashboard: any = {
  salaryAccount: mockSalaryAccount,
  salaryBalanceKobo: 85000000,
  totalAllocatedKobo: 61250000,
  totalWalletBalanceKobo: 161000000,
  remainingSalaryKobo: 23750000,
  nextSalaryDate: '2026-12-25T00:00:00Z',
  nextSplitDate: '2026-12-25T00:00:00Z',
  recentTransactions: mockTransactions.slice(0, 5),
  wallets: mockWallets,
};

export const mockKycStatus: any = {
  status: 'approved',
  idType: 'BVN',
  submittedAt: '2025-06-10T10:00:00Z',
  reviewedAt: '2025-06-10T10:05:00Z',
};

export const mockNotifications: any[] = [
  { id: 'not_001', title: 'Notification', message: 'Split ₦61,250 to Emergency account is Lorem ipsum is simply dummy.', read: false, createdAt: '2026-12-14T10:00:00Z' },
  { id: 'not_002', title: 'Welcome', message: 'Welcome to Paysplit your next step is to complete onboarding Lorem ipsum is simply dummy.', read: true, createdAt: '2026-12-13T10:00:00Z' },
];
