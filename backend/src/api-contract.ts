/**
 * The shapes this API actually returns.
 *
 * Nothing here is written by hand: each type is derived from the function that
 * builds the response, so it cannot drift from the implementation. Change a
 * presenter and these change with it.
 *
 * `npm run generate:types` expands them into plain TypeScript for the web app,
 * applying the two transformations JSON makes on the way out:
 *   - bigint -> number (see lib/bigint-json.ts, which serialises kobo as a number)
 *   - Date   -> string (ISO, via JSON.stringify)
 */
import { AuthService } from './services/auth.service';
import { AccountsService } from './services/accounts.service';
import { WalletsService } from './services/wallets.service';
import { BeneficiariesService } from './services/beneficiaries.service';
import { RulesService } from './services/rules.service';
import { ExecutionsService } from './services/executions.service';
import { AdminService } from './services/admin.service';
import { KycService } from './services/kyc.service';

type Returns<T> = Awaited<T>;
type ElementOf<T> = T extends readonly (infer E)[] ? E : never;

export type User = Returns<ReturnType<AuthService['me']>>;

export type SalaryAccount = NonNullable<
  Returns<ReturnType<AccountsService['getWithBalance']>>
>;

export type Wallet = ElementOf<Returns<ReturnType<WalletsService['list']>>>;
export type WalletDetail = Returns<ReturnType<WalletsService['detail']>>;

export type Beneficiary = ElementOf<Returns<ReturnType<BeneficiariesService['list']>>>;
export type BeneficiaryDetail = Returns<ReturnType<BeneficiariesService['detail']>>;

export type SplitRule = ElementOf<Returns<ReturnType<RulesService['list']>>>;

export type SplitExecution = ElementOf<Returns<ReturnType<ExecutionsService['list']>>>;
export type SplitExecutionDetail = Returns<ReturnType<ExecutionsService['detail']>>;
export type SplitPreview = Returns<ReturnType<ExecutionsService['preview']>>;

export type KycStatus = Returns<ReturnType<KycService['status']>>;

export type AdminStats = Returns<ReturnType<AdminService['stats']>>;
export type AdminUserDetail = Returns<ReturnType<AdminService['user']>>;

/**
 * Assembled in the dashboard router rather than a service, so it is composed
 * here from the same pieces that router puts together.
 */
export type DashboardData = {
  user: User;
  salaryAccount: SalaryAccount | null;
  wallets: Wallet[];
  beneficiaries: Beneficiary[];
  rules: SplitRule[];
  latestSalary: SalaryPayment | null;
  recentExecutions: SplitExecution[];
  unreadNotifications: number;
};

/** The dashboard returns the row as it stands, so take the shape from Prisma. */
export type SalaryPayment = import('@prisma/client').SalaryPayment;
