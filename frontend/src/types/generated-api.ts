/**
 * GENERATED FILE — DO NOT EDIT BY HAND.
 *
 * Produced from backend/src/api-contract.ts by `npm run generate:types` in the
 * backend. Each type is derived from the function that builds the response, so
 * editing this file only hides drift rather than fixing it; change the backend
 * and regenerate.
 *
 * bigint is serialised as a number, and Date as an ISO string.
 */

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: null | string;
  country: null | string;
  salaryDay: null | number;
  emailVerified: boolean;
  kycStatus: "NOT_STARTED" | "IN_PROGRESS" | "PENDING_REVIEW" | "ACTION_REQUIRED" | "APPROVED" | "REJECTED" | "REVERIFICATION_REQUIRED";
  role: "USER" | "ADMIN";
  createdAt: string;
  passwordChangedAt: null | string;
  emailNotifications: {
  salary: boolean;
  splits: boolean;
  transfers: boolean;
};
}

export interface SalaryAccount {
  availableBalanceKobo: number;
  id: string;
  createdAt: string;
  userId: string;
  providerRef: string;
  provider: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
}

export interface Wallet {
  rule: null | {
  id: string;
  name: string;
  method: "FIXED" | "PERCENT";
  amountKobo: null | number;
  percentage: null | number;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
  createdAt: string;
  updatedAt: string;
};
  id: string;
  name: string;
  category: "SAVINGS" | "EMERGENCY" | "RENT" | "BILLS" | "EDUCATION" | "TRAVEL" | "INVESTMENT" | "OTHER";
  description: null | string;
  balanceKobo: number;
  targetKobo: null | number;
  targetProgressPercent: null | number;
  createdAt: string;
}

export interface WalletDetail {
  totalAllocatedKobo: number;
  totalMovedToSalaryKobo: number;
  rule: null | {
  id: string;
  name: string;
  method: "FIXED" | "PERCENT";
  amountKobo: null | number;
  percentage: null | number;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
  createdAt: string;
  updatedAt: string;
};
  recentActivity: ({
  id: string;
  reference: string;
  type: "SALARY_RECEIVED" | "WALLET_ALLOCATION" | "PAYOUT_INITIATED" | "PAYOUT_SETTLED" | "PAYOUT_REVERSED" | "WALLET_TO_SALARY";
  description: string;
  direction: string;
  amountKobo: number;
  createdAt: string;
})[];
  id: string;
  name: string;
  category: "SAVINGS" | "EMERGENCY" | "RENT" | "BILLS" | "EDUCATION" | "TRAVEL" | "INVESTMENT" | "OTHER";
  description: null | string;
  balanceKobo: number;
  targetKobo: null | number;
  targetProgressPercent: null | number;
  createdAt: string;
}

export interface Beneficiary {
  rule: null | {
  id: string;
  name: string;
  method: "FIXED" | "PERCENT";
  amountKobo: null | number;
  percentage: null | number;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
  createdAt: string;
  updatedAt: string;
};
  id: string;
  name: string;
  category: "RENT" | "BILLS" | "EDUCATION" | "OTHER" | "FAMILY" | "PERSONAL" | "UTILITIES";
  bankCode: string;
  bankName: string;
  accountNumberMasked: string;
  accountName: string;
  narration: null | string;
  createdAt: string;
}

export interface BeneficiaryDetail {
  rule: null | {
  id: string;
  name: string;
  method: "FIXED" | "PERCENT";
  amountKobo: null | number;
  percentage: null | number;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
  createdAt: string;
  updatedAt: string;
};
  recentTransfers: ({
  id: string;
  reference: string;
  amountKobo: number;
  status: "PENDING" | "RETRYING" | "SUCCESS" | "FAILED";
  reason: null | string;
  createdAt: string;
  completedAt: null | string;
})[];
  id: string;
  name: string;
  category: "RENT" | "BILLS" | "EDUCATION" | "OTHER" | "FAMILY" | "PERSONAL" | "UTILITIES";
  bankCode: string;
  bankName: string;
  accountNumberMasked: string;
  accountName: string;
  narration: null | string;
  createdAt: string;
}

export interface SplitRule {
  allocatedThisMonthKobo: number;
  id: string;
  name: string;
  destinationType: string;
  destination: null | {
  id: string;
  name: string;
};
  method: "FIXED" | "PERCENT";
  amountKobo: null | number;
  percentage: null | number;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
  createdAt: string;
  updatedAt: string;
}

export interface SplitExecution {
  id: string;
  createdAt: string;
  userId: string;
  status: "PENDING" | "FAILED" | "SUCCESSFUL" | "PARTIALLY_COMPLETED";
  completedAt: null | string;
  availableKobo: number;
  salaryPaymentId: null | string;
  trigger: "ADMIN" | "AUTO" | "MANUAL";
  autoRunKey: null | string;
  idempotencyKey: null | string;
  baseKobo: number;
  allocatedKobo: number;
  remainingKobo: number;
}

export interface SplitExecutionDetail {
  allocations: ({
  transfer: null | {
  id: string;
  status: "PENDING" | "RETRYING" | "SUCCESS" | "FAILED";
  reference: string;
  reason: null | string;
  completedAt: null | string;
};
  id: string;
  createdAt: string;
  method: "FIXED" | "PERCENT";
  amountKobo: number;
  priority: number;
  status: "PENDING" | "SUCCESS" | "FAILED" | "SKIPPED_INSUFFICIENT_FUNDS" | "SKIPPED_ZERO_AMOUNT" | "SKIPPED_LIMIT";
  executionId: string;
  reason: null | string;
  ruleId: null | string;
  ruleName: string;
  destinationType: "WALLET" | "BENEFICIARY";
  destinationId: string;
  destinationName: string;
  ruleValue: number;
  requestedKobo: number;
  availableKobo: number;
})[];
  id: string;
  createdAt: string;
  userId: string;
  status: "PENDING" | "FAILED" | "SUCCESSFUL" | "PARTIALLY_COMPLETED";
  completedAt: null | string;
  availableKobo: number;
  salaryPaymentId: null | string;
  trigger: "ADMIN" | "AUTO" | "MANUAL";
  autoRunKey: null | string;
  idempotencyKey: null | string;
  baseKobo: number;
  allocatedKobo: number;
  remainingKobo: number;
}

export interface SplitPreview {
  baseKobo: number;
  availableKobo: number;
  allocatedKobo: number;
  remainingKobo: number;
  allocations: ({
  ruleId: string;
  ruleName: string;
  destinationType: string;
  destinationName: undefined | string;
  priority: number;
  requestedKobo: number;
  amountKobo: number;
  outcome: "ALLOCATE" | "SKIP_INSUFFICIENT_FUNDS" | "SKIP_ZERO_AMOUNT" | "SKIP_LIMIT";
  reason: string;
})[];
}

export interface KycStatus {
  status: "NOT_STARTED" | "IN_PROGRESS" | "PENDING_REVIEW" | "ACTION_REQUIRED" | "APPROVED" | "REJECTED" | "REVERIFICATION_REQUIRED";
  idType: null | "BVN" | "NIN";
  idNumberMasked: null | string;
  attempts: number;
  reason: null | string;
  nextStep: null | string;
}

export interface AdminStats {
  totalUsers: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  totalSalaryPaidKobo: number;
  salaryPaymentsCount: number;
  testPayInsKobo: number;
  testPayInsCount: number;
}

export interface AdminUserDetail {
  profile: {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: null | string;
  country: null | string;
  salaryDay: null | number;
  emailVerified: boolean;
  kycStatus: "NOT_STARTED" | "IN_PROGRESS" | "PENDING_REVIEW" | "ACTION_REQUIRED" | "APPROVED" | "REJECTED" | "REVERIFICATION_REQUIRED";
  createdAt: string;
};
  salaryAccount: null | {
  availableBalanceKobo: number;
  id: string;
  createdAt: string;
  userId: string;
  providerRef: string;
  provider: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
};
  payIn: {
  activeRules: ({
  name: string;
  id: string;
  createdAt: string;
  updatedAt: string;
  userId: string;
  walletId: null | string;
  beneficiaryId: null | string;
  method: "FIXED" | "PERCENT";
  amountKobo: null | number;
  percentBps: null | number;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
})[];
  recent: ({
  id: string;
  status: "FAILED" | "REQUESTED" | "CONFIRMED";
  amountKobo: number;
  reason: null | string;
  note: null | string;
  createdAt: string;
  confirmedAt: null | string;
})[];
  eligible: boolean;
  reason: string;
} | {
  activeRules: ({
  name: string;
  id: string;
  createdAt: string;
  updatedAt: string;
  userId: string;
  walletId: null | string;
  beneficiaryId: null | string;
  method: "FIXED" | "PERCENT";
  amountKobo: null | number;
  percentBps: null | number;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
})[];
  recent: ({
  id: string;
  status: "FAILED" | "REQUESTED" | "CONFIRMED";
  amountKobo: number;
  reason: null | string;
  note: null | string;
  createdAt: string;
  confirmedAt: null | string;
})[];
  eligible: boolean;
  reason: null;
};
  wallets: ({
  id: string;
  name: string;
  category: "SAVINGS" | "EMERGENCY" | "RENT" | "BILLS" | "EDUCATION" | "TRAVEL" | "INVESTMENT" | "OTHER";
  targetKobo: null | number;
  balanceKobo: number;
  rule: null | {
  id: string;
  name: string;
  method: "FIXED" | "PERCENT";
  amountKobo: null | number;
  percentage: null | number;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
  createdAt: string;
  updatedAt: string;
};
})[];
  beneficiaries: ({
  id: string;
  name: string;
  category: "RENT" | "BILLS" | "EDUCATION" | "OTHER" | "FAMILY" | "PERSONAL" | "UTILITIES";
  bankName: string;
  accountName: string;
  accountNumberMasked: string;
  rule: null | {
  id: string;
  name: string;
  method: "FIXED" | "PERCENT";
  amountKobo: null | number;
  percentage: null | number;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
  createdAt: string;
  updatedAt: string;
};
})[];
  rules: (null | {
  id: string;
  name: string;
  method: "FIXED" | "PERCENT";
  amountKobo: null | number;
  percentage: null | number;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
  createdAt: string;
  updatedAt: string;
})[];
  salaryPayments: ({
  id: string;
  createdAt: string;
  userId: string;
  providerRef: string;
  provider: string;
  amountKobo: number;
  salaryAccountId: string;
  isTest: boolean;
  initiatedById: null | string;
  receivedAt: string;
  autoSplitCheckedAt: null | string;
})[];
  executions: ({
  allocations: ({
  id: string;
  createdAt: string;
  method: "FIXED" | "PERCENT";
  amountKobo: number;
  priority: number;
  status: "PENDING" | "SUCCESS" | "FAILED" | "SKIPPED_INSUFFICIENT_FUNDS" | "SKIPPED_ZERO_AMOUNT" | "SKIPPED_LIMIT";
  executionId: string;
  reason: null | string;
  ruleId: null | string;
  ruleName: string;
  destinationType: "WALLET" | "BENEFICIARY";
  destinationId: string;
  destinationName: string;
  ruleValue: number;
  requestedKobo: number;
  availableKobo: number;
})[];
  id: string;
  createdAt: string;
  userId: string;
  status: "PENDING" | "FAILED" | "SUCCESSFUL" | "PARTIALLY_COMPLETED";
  completedAt: null | string;
  availableKobo: number;
  salaryPaymentId: null | string;
  trigger: "ADMIN" | "AUTO" | "MANUAL";
  autoRunKey: null | string;
  idempotencyKey: null | string;
  baseKobo: number;
  allocatedKobo: number;
  remainingKobo: number;
})[];
}

export interface DashboardData {
  user: {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: null | string;
  country: null | string;
  salaryDay: null | number;
  emailVerified: boolean;
  kycStatus: "NOT_STARTED" | "IN_PROGRESS" | "PENDING_REVIEW" | "ACTION_REQUIRED" | "APPROVED" | "REJECTED" | "REVERIFICATION_REQUIRED";
  role: "USER" | "ADMIN";
  createdAt: string;
  passwordChangedAt: null | string;
  emailNotifications: {
  salary: boolean;
  splits: boolean;
  transfers: boolean;
};
};
  salaryAccount: null | {
  availableBalanceKobo: number;
  id: string;
  createdAt: string;
  userId: string;
  providerRef: string;
  provider: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
};
  wallets: ({
  rule: null | {
  id: string;
  name: string;
  method: "FIXED" | "PERCENT";
  amountKobo: null | number;
  percentage: null | number;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
  createdAt: string;
  updatedAt: string;
};
  id: string;
  name: string;
  category: "SAVINGS" | "EMERGENCY" | "RENT" | "BILLS" | "EDUCATION" | "TRAVEL" | "INVESTMENT" | "OTHER";
  description: null | string;
  balanceKobo: number;
  targetKobo: null | number;
  targetProgressPercent: null | number;
  createdAt: string;
})[];
  beneficiaries: ({
  rule: null | {
  id: string;
  name: string;
  method: "FIXED" | "PERCENT";
  amountKobo: null | number;
  percentage: null | number;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
  createdAt: string;
  updatedAt: string;
};
  id: string;
  name: string;
  category: "RENT" | "BILLS" | "EDUCATION" | "OTHER" | "FAMILY" | "PERSONAL" | "UTILITIES";
  bankCode: string;
  bankName: string;
  accountNumberMasked: string;
  accountName: string;
  narration: null | string;
  createdAt: string;
})[];
  rules: ({
  allocatedThisMonthKobo: number;
  id: string;
  name: string;
  destinationType: string;
  destination: null | {
  id: string;
  name: string;
};
  method: "FIXED" | "PERCENT";
  amountKobo: null | number;
  percentage: null | number;
  priority: number;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
  createdAt: string;
  updatedAt: string;
})[];
  latestSalary: null | {
  id: string;
  createdAt: string;
  userId: string;
  providerRef: string;
  provider: string;
  amountKobo: number;
  salaryAccountId: string;
  isTest: boolean;
  initiatedById: null | string;
  receivedAt: string;
  autoSplitCheckedAt: null | string;
};
  recentExecutions: ({
  id: string;
  createdAt: string;
  userId: string;
  status: "PENDING" | "FAILED" | "SUCCESSFUL" | "PARTIALLY_COMPLETED";
  completedAt: null | string;
  availableKobo: number;
  salaryPaymentId: null | string;
  trigger: "ADMIN" | "AUTO" | "MANUAL";
  autoRunKey: null | string;
  idempotencyKey: null | string;
  baseKobo: number;
  allocatedKobo: number;
  remainingKobo: number;
})[];
  unreadNotifications: number;
}

export interface SalaryPayment {
  id: string;
  createdAt: string;
  userId: string;
  providerRef: string;
  provider: string;
  amountKobo: number;
  salaryAccountId: string;
  isTest: boolean;
  initiatedById: null | string;
  receivedAt: string;
  autoSplitCheckedAt: null | string;
}
