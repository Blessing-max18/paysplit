import { getPrisma } from './lib/prisma';
import { getEnv } from './config/env';

import { AuditService } from './services/audit.service';
import { NotificationsService } from './services/notifications.service';
import { LedgerService } from './services/ledger.service';
import { AuthService } from './services/auth.service';
import { AccountsService } from './services/accounts.service';
import { KycService, KycRegionRouter } from './services/kyc.service';
import { WalletsService } from './services/wallets.service';
import { TransactionsService } from './services/transactions.service';
import { BeneficiariesService } from './services/beneficiaries.service';
import { RulesService } from './services/rules.service';
import { TransfersService } from './services/transfers.service';
import { ExecutionsService } from './services/executions.service';
import { SalaryService } from './services/salary.service';
import { WebhooksService } from './services/webhooks.service';
import { AdminService } from './services/admin.service';

import { EmailProvider } from './providers/email.provider';
import { PaymentProvider } from './providers/payment.provider';
import { VerificationProvider } from './providers/verification.provider';
import { ZeptoMailProvider } from './providers/zeptomail.provider';
import { ResendProvider } from './providers/resend.provider';
import { BrevoProvider } from './providers/brevo.provider';
import { HePaidProvider } from './providers/hepaid.provider';
import { DojahProvider } from './providers/dojah.provider';
import { SandboxKycProvider } from './providers/sandbox-kyc.provider';

function pickEmailProvider(env: ReturnType<typeof getEnv>) {
  if (env.BREVO_API_KEY) return new BrevoProvider(env);
  if (env.RESEND_API_KEY) return new ResendProvider(env);
  return new ZeptoMailProvider(env);
}

/**
 * Swappable outbound edges. Nothing in the app passes these; they exist so tests
 * can run the real services against fakes instead of calling a live gateway,
 * sending real email, or needing credentials.
 */
export type ContainerOverrides = {
  emailProvider?: EmailProvider;
  paymentProvider?: PaymentProvider;
  verificationProvider?: VerificationProvider;
};

export function createContainer(overrides: ContainerOverrides = {}) {
  const env = getEnv();
  const prisma = getPrisma();

  const emailProvider = overrides.emailProvider ?? pickEmailProvider(env);
  const paymentProvider = overrides.paymentProvider ?? new HePaidProvider(env);
  const verificationProvider =
    overrides.verificationProvider ??
    (env.SANDBOX_MODE ? new SandboxKycProvider() : new DojahProvider(env));

  const audit = new AuditService(prisma);
  const notifications = new NotificationsService(prisma, emailProvider);
  const ledger = new LedgerService(prisma);

  const auth = new AuthService(prisma, env, audit, notifications, emailProvider);
  const accounts = new AccountsService(prisma, audit, notifications, env, paymentProvider, ledger);
  const kycRouter = new KycRegionRouter(verificationProvider);
  const kyc = new KycService(prisma, kycRouter, accounts, audit, notifications, env);
  const wallets = new WalletsService(prisma, ledger, audit);
  const transactions = new TransactionsService(prisma);
  const beneficiaries = new BeneficiariesService(prisma, audit, env, paymentProvider);
  const rules = new RulesService(prisma, audit);

  const transfers = new TransfersService(prisma, ledger, notifications, env, paymentProvider);
  const executions = new ExecutionsService(prisma, ledger, transfers, audit, env);
  const salary = new SalaryService(prisma, ledger, executions, notifications, audit, paymentProvider);
  const webhooks = new WebhooksService(prisma, salary, transfers, paymentProvider);
  const admin = new AdminService(prisma, ledger, audit, paymentProvider);

  return {
    env, prisma, emailProvider, paymentProvider, verificationProvider,
    audit, notifications, ledger, auth, accounts, kyc, wallets,
    beneficiaries, rules, transfers, executions, salary, webhooks, admin, transactions,
  };
}

export type Container = ReturnType<typeof createContainer>;
