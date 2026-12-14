export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  country?: string;
  salaryDay?: number;
  kycStatus: 'none' | 'pending' | 'approved' | 'rejected';
  profileComplete: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface SalaryAccount {
  id: string;
  accountNumber: string;
  bankName: string;
  balanceKobo: number;
  createdAt: string;
}

export interface Wallet {
  id: string;
  name: string;
  category: string;
  balanceKobo: number;
  targetKobo?: number;
  description?: string;
  accentColor?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Beneficiary {
  id: string;
  name: string;
  category: string;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  narration?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Bank {
  code: string;
  name: string;
}

export interface SplitRule {
  id: string;
  name: string;
  walletId?: string;
  beneficiaryId?: string;
  wallet?: Wallet;
  beneficiary?: Beneficiary;
  method: 'fixed' | 'percentage';
  amountKobo?: number;
  percentBps?: number;
  priority: number;
  status: 'active' | 'paused' | 'draft';
  createdAt: string;
  updatedAt: string;
}

export interface SplitExecution {
  id: string;
  salaryAmountKobo: number;
  totalAllocatedKobo: number;
  remainingKobo: number;
  status: 'completed' | 'partial' | 'failed';
  items: SplitExecutionItem[];
  createdAt: string;
}

export interface SplitExecutionItem {
  ruleId: string;
  ruleName: string;
  requestedKobo: number;
  actualKobo: number;
  status: 'success' | 'failed' | 'skipped';
  skipReason?: string;
  destinationType: 'wallet' | 'beneficiary';
  destinationName: string;
}

export interface Transaction {
  id: string;
  reference: string;
  type: string;
  amountKobo: number;
  status: 'success' | 'pending' | 'failed';
  source: string;
  destination: string;
  category?: string;
  fees?: number;
  providerRef?: string;
  createdAt: string;
}

export interface DashboardData {
  salaryAccount: SalaryAccount;
  salaryBalanceKobo: number;
  totalAllocatedKobo: number;
  totalWalletBalanceKobo: number;
  remainingSalaryKobo: number;
  nextSalaryDate?: string;
  nextSplitDate?: string;
  recentTransactions: Transaction[];
  wallets: Wallet[];
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  cursor?: string;
  hasMore: boolean;
  total?: number;
}

export interface KycStartRequest {
  idType: 'BVN' | 'NIN';
  idNumber: string;
}

export interface KycSelfieRequest {
  imageBase64: string;
}

export interface KycStatus {
  status: 'none' | 'pending' | 'approved' | 'rejected';
  idType?: string;
  submittedAt?: string;
  reviewedAt?: string;
}
