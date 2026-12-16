export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  country?: string;
  salaryDay?: number;
  emailVerified: boolean;
  kycStatus: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  role: 'USER' | 'ADMIN';
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

// Mirrors getWithBalance() in backend/src/services/accounts.service.ts. The
// balance is summed from the ledger, not stored on the row, and is returned as
// availableBalanceKobo — there is no `balanceKobo` here.
export interface SalaryAccount {
  id: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
  availableBalanceKobo: number;
  createdAt: string;
}

export interface Wallet {
  id: string;
  name: string;
  category: string;
  description?: string;
  balanceKobo: number;
  targetKobo?: number;
  targetProgressPercent?: number | null;
  rule?: SplitRule | null;
  createdAt: string;
}

// Mirrors `present()` in backend/src/services/beneficiaries.service.ts. The full
// account number is encrypted at rest and deliberately never leaves the server,
// so only the masked form ("******1234") is available to the client.
export interface Beneficiary {
  id: string;
  name: string;
  category: string;
  bankCode: string;
  bankName: string;
  accountNumberMasked: string;
  accountName: string;
  narration?: string;
  createdAt: string;
}

export interface Bank {
  code: string;
  name: string;
}

export interface SplitRule {
  id: string;
  name: string;
  destinationType: 'WALLET' | 'BENEFICIARY';
  destination?: Wallet | Beneficiary | null;
  method: 'FIXED' | 'PERCENT';
  amountKobo?: number | null;
  percentage?: number | null;
  priority: number;
  status: 'ACTIVE' | 'PAUSED' | 'DRAFT';
  createdAt: string;
  updatedAt: string;
}

export interface SplitExecution {
  id: string;
  salaryAmountKobo: number;
  totalAllocatedKobo: number;
  remainingKobo: number;
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED';
  items: SplitExecutionItem[];
  createdAt: string;
}

export interface SplitExecutionItem {
  ruleId: string;
  ruleName: string;
  requestedKobo: number;
  actualKobo: number;
  status: 'SUCCESS' | 'FAILED' | 'SKIPPED';
  skipReason?: string;
  destinationType: 'WALLET' | 'BENEFICIARY';
  destinationName: string;
}

export interface SalaryPayment {
  id: string;
  userId: string;
  amountKobo: number;
  isTest: boolean;
  receivedAt: string;
  createdAt: string;
}

export interface Transfer {
  id: string;
  userId: string;
  amountKobo: number;
  status: string;
  beneficiary?: {
    name: string;
    bankName: string;
    accountNumberLast4: string;
  };
  createdAt: string;
}

export interface DashboardData {
  user: User;
  salaryAccount: SalaryAccount | null;
  wallets: Wallet[];
  beneficiaries: Beneficiary[];
  rules: SplitRule[];
  latestSalary: SalaryPayment | null;
  recentExecutions: SplitExecution[];
  unreadNotifications: number;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  type: string;
  read: boolean;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  cursor?: string;
  hasMore: boolean;
  total?: number;
}

export interface KycStatus {
  status: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
  idType?: string;
  submittedAt?: string;
  reviewedAt?: string;
}
