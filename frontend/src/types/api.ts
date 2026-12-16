/**
 * API types.
 *
 * Everything the server returns is re-exported from `generated-api.ts`, which is
 * produced from the backend's own code by `npm run generate:types` there. Do not
 * redeclare those shapes here — a hand-written copy is exactly how the client
 * came to read fields the server never sent.
 *
 * Only shapes with no server-side counterpart are declared below.
 */
export type {
  User,
  SalaryAccount,
  SalaryPayment,
  Wallet,
  WalletDetail,
  Beneficiary,
  BeneficiaryDetail,
  SplitRule,
  SplitExecution,
  SplitExecutionDetail,
  SplitPreview,
  KycStatus,
  AdminStats,
  AdminUserDetail,
  DashboardData,
} from './generated-api';

/** Issued by /auth/login, /auth/refresh and /auth/verify-email. */
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

/** From the payment provider's bank list, not our database. */
export interface Bank {
  code: string;
  name: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  type: string;
  read: boolean;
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

export interface PaginatedResponse<T> {
  data: T[];
  cursor?: string;
  hasMore: boolean;
  total?: number;
}
