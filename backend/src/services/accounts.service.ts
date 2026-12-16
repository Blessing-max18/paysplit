import pino from 'pino';
import { PrismaClient } from '@prisma/client';
import { Env } from '../config/env';
import { AuditService } from './audit.service';
import { NotificationsService } from './notifications.service';
import { LedgerService } from './ledger.service';
import { PaymentProvider } from '../providers/payment.provider';
import { BadGatewayError } from '../lib/errors';

const logger = pino({ name: 'accounts' });

export class AccountsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly config: Env,
    private readonly payments: PaymentProvider,
    private readonly ledger: LedgerService,
  ) {}

  get(userId: string) {
    return this.prisma.salaryAccount.findUnique({ where: { userId } });
  }

  /**
   * The account plus what is actually sitting in it.
   *
   * The balance lives in the ledger, not on the row, so it has to be summed —
   * callers that render "available to split" need this rather than `get`.
   */
  async getWithBalance(userId: string) {
    const account = await this.get(userId);
    if (!account) return null;
    const ledgerAccount = await this.ledger.salary(this.prisma, userId);
    return {
      ...account,
      availableBalanceKobo: await this.ledger.balance(this.prisma, ledgerAccount),
    };
  }

  async provision(userId: string, bvn?: string) {
    const existing = await this.get(userId);
    if (existing) return existing;

    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const bvnToUse = bvn ?? (this.config.SANDBOX_MODE ? '12345678901' : undefined);

    let account;
    try {
      account = await this.payments.createVirtualAccount({
        reference: `va-${user.id}`,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        bvn: bvnToUse,
      });
    } catch (err) {
      logger.error(`Salary account provisioning failed for ${userId}: ${(err as Error).message}`);
      throw new BadGatewayError('We could not create your salary account right now. Please try again shortly.');
    }

    const saved = await this.prisma.salaryAccount.upsert({
      where: { userId },
      update: {},
      create: {
        userId,
        provider: this.payments.name,
        providerRef: account.providerRef,
        accountNumber: account.accountNumber,
        accountName: account.accountName,
        bankName: account.bankName,
      },
    });
    await this.audit.log({
      action: 'salary_account.provisioned',
      actorId: userId,
      entityType: 'SalaryAccount',
      entityId: saved.id,
    });
    await this.notifications.notify({
      userId,
      type: 'salary_account.ready',
      title: 'Your salary account is ready',
      body: `Share these details with your employer: ${saved.accountNumber} (${saved.bankName}, ${saved.accountName}).`,
      dedupeKey: `salary-account:${userId}`,
    });
    return saved;
  }
}
