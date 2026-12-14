import { Prisma, PrismaClient } from '@prisma/client';
import { AuditService } from './audit.service';
import { formatNaira } from '../lib/money';
import { LedgerService } from './ledger.service';
import { NotificationsService } from './notifications.service';
import { PaymentProvider, VerifiedPayIn } from '../providers/payment.provider';
import { ExecutionsService } from './executions.service';

export class SalaryService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly ledger: LedgerService,
    private readonly executions: ExecutionsService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly payments: PaymentProvider,
  ) {}

  async handlePayIn(providerRef: string) {
    const verified = await this.payments.verifyPayIn(providerRef);
    return this.recordPayIn(verified);
  }

  async recordPayIn(verified: VerifiedPayIn) {
    if (!verified.successful || verified.currency !== 'NGN' || verified.amountKobo <= 0n) {
      console.warn(`Ignoring pay-in ${verified.providerRef}: not a successful NGN payment`);
      return null;
    }

    const adminPayIn = verified.accountRef?.startsWith('adminpay-')
      ? await this.prisma.adminPayIn.findUnique({ where: { id: verified.accountRef.slice('adminpay-'.length) } })
      : null;

    const account = adminPayIn
      ? await this.prisma.salaryAccount.findUnique({ where: { userId: adminPayIn.userId } })
      : await this.findSalaryAccount(verified);
    if (!account) {
      throw new Error(`No salary account matches pay-in ${verified.providerRef}`);
    }

    let payment;
    let isNew = true;
    try {
      payment = await this.prisma.$transaction(async (tx) => {
        const created = await tx.salaryPayment.create({
          data: {
            userId: account.userId, salaryAccountId: account.id,
            provider: this.payments.name, providerRef: verified.providerRef,
            amountKobo: verified.amountKobo, isTest: !!adminPayIn,
            initiatedById: adminPayIn?.adminId, receivedAt: verified.paidAt,
          },
        });
        if (adminPayIn) {
          await tx.adminPayIn.update({
            where: { id: adminPayIn.id },
            data: { status: 'CONFIRMED', salaryPaymentId: created.id, providerRef: verified.providerRef, confirmedAt: new Date() },
          });
        }
        await this.ledger.recordSalaryReceived(tx, {
          userId: account.userId, amountKobo: verified.amountKobo, salaryPaymentId: created.id,
        });
        return created;
      });
    } catch (err) {
      if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')) throw err;
      isNew = false;
      payment = await this.prisma.salaryPayment.findUniqueOrThrow({
        where: { provider_providerRef: { provider: this.payments.name, providerRef: verified.providerRef } },
      });
    }

    if (isNew) {
      await this.audit.log({
        action: adminPayIn ? 'salary.test_payin_confirmed' : 'salary.received',
        actorId: adminPayIn?.adminId ?? account.userId,
        entityType: 'SalaryPayment', entityId: payment.id,
      });
      await this.notifications.notify({
        userId: account.userId, type: 'salary.received', title: 'Salary received',
        body: `${formatNaira(payment.amountKobo)} arrived in your salary account.`,
        dedupeKey: `salary:${payment.id}`,
      });
    }

    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: account.userId } });
    if (user.kycStatus === 'APPROVED') {
      await this.executions.runAuto(payment.id);
    }
    return payment;
  }

  private async findSalaryAccount(payIn: VerifiedPayIn) {
    if (payIn.accountRef?.startsWith('va-')) {
      const byUser = await this.prisma.salaryAccount.findUnique({ where: { userId: payIn.accountRef.slice(3) } });
      if (byUser) return byUser;
    }
    if (payIn.accountRef) {
      const byRef = await this.prisma.salaryAccount.findUnique({ where: { providerRef: payIn.accountRef } });
      if (byRef) return byRef;
    }
    if (payIn.customerEmail) {
      const user = await this.prisma.user.findUnique({
        where: { email: payIn.customerEmail.toLowerCase() },
        include: { salaryAccount: true },
      });
      if (user?.salaryAccount) return user.salaryAccount;
    }
    return null;
  }
}
