import { PrismaClient } from '@prisma/client';
import { Env } from '../config/env';
import { decrypt } from '../lib/crypto';
import { formatNaira } from '../lib/money';
import { LedgerService } from './ledger.service';
import { NotificationsService } from './notifications.service';
import { PaymentProvider, ProviderError, TransferResult } from '../providers/payment.provider';
import { executionStatus } from './split-engine';

export class TransfersService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly ledger: LedgerService,
    private readonly notifications: NotificationsService,
    private readonly config: Env,
    private readonly payments: PaymentProvider,
  ) {}

  async dispatch(transferId: string) {
    const transfer = await this.prisma.transfer.findUnique({
      where: { id: transferId },
      include: { beneficiary: true },
    });
    if (!transfer || (transfer.status !== 'PENDING' && transfer.status !== 'RETRYING')) return;

    await this.prisma.transfer.update({
      where: { id: transfer.id },
      data: { attempts: { increment: 1 }, lastCheckedAt: new Date() },
    });

    let result: TransferResult;
    try {
      result = await this.payments.transfer({
        reference: transfer.reference,
        amountKobo: transfer.amountKobo,
        bankCode: transfer.beneficiary.bankCode,
        accountNumber: decrypt(transfer.beneficiary.accountNumberEncrypted, this.config.ENCRYPTION_KEY),
        narration: transfer.beneficiary.narration ?? 'PaySplit salary split',
      });
    } catch (err) {
      const retryable = !(err instanceof ProviderError) || err.retryable;
      const message = (err as Error).message;
      if (retryable) {
        await this.prisma.transfer.updateMany({
          where: { id: transfer.id, status: { in: ['PENDING', 'RETRYING'] } },
          data: { status: 'RETRYING', reason: message },
        });
        return;
      }
      await this.fail(transfer.id, message);
      return;
    }

    await this.applyResult(transfer.id, result);
  }

  async applyResult(transferId: string, result: TransferResult) {
    if (result.status === 'SUCCESS') return this.settle(transferId, result.providerId);
    if (result.status === 'FAILED') return this.fail(transferId, result.reason ?? 'Transfer failed at the bank');

    await this.prisma.transfer.updateMany({
      where: { id: transferId, status: { in: ['PENDING', 'RETRYING'] } },
      data: { status: 'PENDING', providerId: result.providerId ?? undefined, lastCheckedAt: new Date() },
    });
  }

  async settle(transferId: string, providerId: string | null = null) {
    const transfer = await this.prisma.$transaction(async (tx) => {
      const changed = await tx.transfer.updateMany({
        where: { id: transferId, status: { in: ['PENDING', 'RETRYING'] } },
        data: { status: 'SUCCESS', providerId: providerId ?? undefined, reason: null, completedAt: new Date() },
      });
      if (changed.count === 0) return null;

      const t = await tx.transfer.findUniqueOrThrow({ where: { id: transferId }, include: { beneficiary: true } });
      await this.ledger.recordPayoutSettled(tx, {
        userId: t.userId, amountKobo: t.amountKobo, transferId: t.id, beneficiaryName: t.beneficiary.name,
      });
      if (t.allocationId) {
        await tx.allocation.update({ where: { id: t.allocationId }, data: { status: 'SUCCESS', reason: null } });
      }
      return t;
    });
    if (!transfer) return;

    await this.notifications.notify({
      userId: transfer.userId, type: 'transfer.successful', title: 'Transfer completed',
      body: `${formatNaira(transfer.amountKobo)} was sent to ${transfer.beneficiary.name} (${transfer.beneficiary.bankName}, ****${transfer.beneficiary.accountNumberLast4}). Reference: ${transfer.reference}.`,
      dedupeKey: `transfer:${transfer.id}:success`,
    });
    await this.refreshExecution(transfer.allocationId);
  }

  async fail(transferId: string, reason: string) {
    const transfer = await this.prisma.$transaction(async (tx) => {
      const changed = await tx.transfer.updateMany({
        where: { id: transferId, status: { in: ['PENDING', 'RETRYING'] } },
        data: { status: 'FAILED', reason, completedAt: new Date() },
      });
      if (changed.count === 0) return null;

      const t = await tx.transfer.findUniqueOrThrow({ where: { id: transferId }, include: { beneficiary: true } });
      await this.ledger.recordPayoutReversed(tx, {
        userId: t.userId, amountKobo: t.amountKobo, transferId: t.id, beneficiaryName: t.beneficiary.name,
      });
      if (t.allocationId) {
        await tx.allocation.update({ where: { id: t.allocationId }, data: { status: 'FAILED', reason } });
      }
      return t;
    });
    if (!transfer) return;

    await this.notifications.notify({
      userId: transfer.userId, type: 'transfer.failed', title: 'Transfer failed',
      body: `Your transfer of ${formatNaira(transfer.amountKobo)} to ${transfer.beneficiary.name} failed (${reason}). The money is back in your salary account.`,
      dedupeKey: `transfer:${transfer.id}:failed`,
    });
    await this.refreshExecution(transfer.allocationId);
  }

  async refreshExecution(allocationId: string | null) {
    if (!allocationId) return;
    const allocation = await this.prisma.allocation.findUnique({ where: { id: allocationId } });
    if (!allocation) return;

    const allocations = await this.prisma.allocation.findMany({ where: { executionId: allocation.executionId } });
    const status = executionStatus(allocations.map((a) => a.status));
    if (status === 'PENDING') return;

    const changed = await this.prisma.splitExecution.updateMany({
      where: { id: allocation.executionId, status: 'PENDING' },
      data: { status, completedAt: new Date() },
    });
    if (changed.count === 1) {
      const execution = await this.prisma.splitExecution.findUniqueOrThrow({ where: { id: allocation.executionId } });
      await this.notifyExecutionFinished(execution);
    }
  }

  async notifyExecutionFinished(execution: { id: string; userId: string; status: string; allocatedKobo: bigint; remainingKobo: bigint }) {
    const titles: Record<string, string> = {
      SUCCESSFUL: 'Salary split completed',
      PARTIALLY_COMPLETED: 'Salary split partly completed',
      FAILED: 'Salary split failed',
    };
    await this.notifications.notify({
      userId: execution.userId, type: 'split.finished',
      title: titles[execution.status] ?? 'Salary split finished',
      body: execution.status === 'FAILED'
        ? 'None of your split rules could be completed. Check the run details in the app.'
        : `Your salary split finished. ${formatNaira(execution.remainingKobo)} was left in your salary account. Open the run in the app to see each allocation.`,
      dedupeKey: `split:${execution.id}:final`,
    });
  }
}
