import { ExecutionTrigger, Prisma, PrismaClient } from '@prisma/client';
import { Env } from '../config/env';
import { AuditService } from './audit.service';
import { lockSalaryAccount } from '../lib/locks';
import { LedgerService } from './ledger.service';
import { AllocationResult, executionStatus, planSplit } from './split-engine';
import { TransfersService } from './transfers.service';
import { BadRequestError, NotFoundError } from '../lib/errors';

type Tx = Prisma.TransactionClient;

const SPLIT_TX_OPTIONS = { maxWait: 10_000, timeout: 60_000 };

const skipReasons: Record<string, string> = {
  SKIP_INSUFFICIENT_FUNDS: 'Not enough money left for this rule when its turn came',
  SKIP_ZERO_AMOUNT: 'Rule worked out to zero',
  SKIP_LIMIT: 'Over the per-transfer or daily payout limit',
};

const statusFor: Record<AllocationResult['outcome'], 'SKIPPED_INSUFFICIENT_FUNDS' | 'SKIPPED_ZERO_AMOUNT' | 'SKIPPED_LIMIT' | null> = {
  ALLOCATE: null,
  SKIP_INSUFFICIENT_FUNDS: 'SKIPPED_INSUFFICIENT_FUNDS',
  SKIP_ZERO_AMOUNT: 'SKIPPED_ZERO_AMOUNT',
  SKIP_LIMIT: 'SKIPPED_LIMIT',
};

export class ExecutionsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly ledger: LedgerService,
    private readonly transfers: TransfersService,
    private readonly audit: AuditService,
    private readonly config: Env,
  ) {}

  async runAuto(salaryPaymentId: string) {
    const payment = await this.prisma.salaryPayment.findUniqueOrThrow({ where: { id: salaryPaymentId } });

    const result = await this.prisma.$transaction(async (tx) => {
      await lockSalaryAccount(tx, payment.userId);

      const existing = await tx.splitExecution.findUnique({ where: { autoRunKey: payment.id } });
      if (existing) return { execution: existing, transferIds: [] as string[] };

      await tx.salaryPayment.update({ where: { id: payment.id }, data: { autoSplitCheckedAt: new Date() } });

      const rules = await this.activeRules(tx, payment.userId);
      if (rules.length === 0) return null;

      return this.execute(tx, {
        userId: payment.userId, trigger: 'AUTO', baseKobo: payment.amountKobo,
        salaryPaymentId: payment.id, autoRunKey: payment.id, rules,
      });
    }, SPLIT_TX_OPTIONS);
    if (!result) return null;

    await this.afterCommit(result.execution, result.transferIds);
    return result.execution;
  }

  async runManual(userId: string, idempotencyKey: string, trigger: ExecutionTrigger = 'MANUAL') {
    const key = `${userId}:${idempotencyKey}`;

    const result = await this.prisma.$transaction(async (tx) => {
      await lockSalaryAccount(tx, userId);

      const existing = await tx.splitExecution.findUnique({ where: { idempotencyKey: key } });
      if (existing) return { execution: existing, transferIds: [] as string[], replay: true };

      const { baseKobo, salaryPaymentId, rules } = await this.manualInputs(tx, userId);
      const run = await this.execute(tx, { userId, trigger, baseKobo, salaryPaymentId, idempotencyKey: key, rules });
      return { ...run, replay: false };
    }, SPLIT_TX_OPTIONS);

    if (!result.replay) {
      await this.audit.log({ action: 'split.run_manual', actorId: userId, entityType: 'SplitExecution', entityId: result.execution.id });
      await this.afterCommit(result.execution, result.transferIds);
    }
    return this.detail(userId, result.execution.id);
  }

  async preview(userId: string) {
    const { baseKobo, rules } = await this.manualInputs(this.prisma, userId);
    const availableKobo = await this.ledger.balance(this.prisma, await this.ledger.salary(this.prisma, userId));
    const plan = planSplit(baseKobo, availableKobo, rules, await this.payoutLimits(this.prisma, userId, rules));
    const byId = new Map(rules.map((r) => [r.id, r]));

    return {
      baseKobo, availableKobo, allocatedKobo: plan.allocatedKobo, remainingKobo: plan.remainingKobo,
      allocations: plan.allocations.map((a) => {
        const rule = byId.get(a.ruleId)!;
        return {
          ruleId: rule.id, ruleName: rule.name,
          destinationType: rule.walletId ? 'WALLET' : 'BENEFICIARY',
          destinationName: rule.wallet?.name ?? rule.beneficiary?.name,
          priority: rule.priority, requestedKobo: a.requestedKobo,
          amountKobo: a.amountKobo, outcome: a.outcome, reason: skipReasons[a.outcome],
        };
      }),
    };
  }

  list(userId: string, take = 20, cursor?: string) {
    return this.prisma.splitExecution.findMany({
      where: { userId }, orderBy: { createdAt: 'desc' }, take: Math.min(take, 50),
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
  }

  async detail(userId: string, id: string) {
    const execution = await this.prisma.splitExecution.findFirst({
      where: { id, userId },
      include: {
        allocations: {
          orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
          include: { transfer: { select: { id: true, reference: true, status: true, reason: true, completedAt: true } } },
        },
      },
    });
    if (!execution) throw new NotFoundError('Split run not found');
    return execution;
  }

  private activeRules(db: Tx | PrismaClient, userId: string) {
    return db.splitRule.findMany({
      where: { userId, status: 'ACTIVE' },
      include: { wallet: true, beneficiary: true },
    });
  }

  private async manualInputs(db: Tx | PrismaClient, userId: string) {
    const latest = await db.salaryPayment.findFirst({ where: { userId }, orderBy: { receivedAt: 'desc' } });
    if (!latest) throw new BadRequestError('No salary has been received yet.');
    const rules = await this.activeRules(db, userId);
    if (rules.length === 0) throw new BadRequestError('Activate at least one split rule first.');
    return { baseKobo: latest.amountKobo, salaryPaymentId: latest.id, rules };
  }

  private async payoutLimits(db: Tx | PrismaClient, userId: string, rules: { id: string; beneficiaryId: string | null }[]) {
    const sentToday = await db.transfer.aggregate({
      where: { userId, status: { not: 'FAILED' }, createdAt: { gte: startOfLagosDay() } },
      _sum: { amountKobo: true },
    });
    const daily = this.config.LIMIT_DAILY_PAYOUT_KOBO;
    const used = sentToday._sum.amountKobo ?? 0n;
    return {
      ruleIds: new Set(rules.filter((r) => r.beneficiaryId).map((r) => r.id)),
      perTransferKobo: this.config.LIMIT_PER_TRANSFER_KOBO,
      dailyRemainingKobo: used >= daily ? 0n : daily - used,
    };
  }

  private async execute(tx: Tx, input: {
    userId: string; trigger: ExecutionTrigger; baseKobo: bigint; salaryPaymentId: string;
    autoRunKey?: string; idempotencyKey?: string;
    rules: Awaited<ReturnType<ExecutionsService['activeRules']>>;
  }) {
    const availableKobo = await this.ledger.balance(tx, await this.ledger.salary(tx, input.userId));
    const limits = await this.payoutLimits(tx, input.userId, input.rules);
    const plan = planSplit(input.baseKobo, availableKobo, input.rules, limits);
    const byId = new Map(input.rules.map((r) => [r.id, r]));

    const execution = await tx.splitExecution.create({
      data: {
        userId: input.userId, salaryPaymentId: input.salaryPaymentId,
        trigger: input.trigger, autoRunKey: input.autoRunKey,
        idempotencyKey: input.idempotencyKey, baseKobo: input.baseKobo,
        availableKobo, allocatedKobo: plan.allocatedKobo, remainingKobo: plan.remainingKobo,
      },
    });

    const statuses: string[] = [];
    const transferIds: string[] = [];

    for (const result of plan.allocations) {
      const rule = byId.get(result.ruleId)!;
      const toWallet = !!rule.wallet;
      const skipped = statusFor[result.outcome];
      const status = skipped ?? (toWallet ? 'SUCCESS' : 'PENDING');

      const allocation = await tx.allocation.create({
        data: {
          executionId: execution.id, ruleId: rule.id, ruleName: rule.name,
          destinationType: toWallet ? 'WALLET' : 'BENEFICIARY',
          destinationId: (rule.walletId ?? rule.beneficiaryId)!,
          destinationName: (rule.wallet?.name ?? rule.beneficiary?.name)!,
          method: rule.method,
          ruleValue: rule.method === 'FIXED' ? rule.amountKobo! : BigInt(rule.percentBps!),
          priority: rule.priority, requestedKobo: result.requestedKobo,
          amountKobo: result.amountKobo, availableKobo: result.availableKobo,
          status, reason: skipped ? skipReasons[result.outcome] : null,
        },
      });
      statuses.push(status);
      if (skipped) continue;

      if (toWallet) {
        await this.ledger.recordWalletAllocation(tx, {
          userId: input.userId, walletId: rule.wallet!.id, walletName: rule.wallet!.name,
          amountKobo: result.amountKobo, allocationId: allocation.id, executionId: execution.id,
        });
      } else {
        const transfer = await tx.transfer.create({
          data: {
            userId: input.userId, beneficiaryId: rule.beneficiary!.id,
            allocationId: allocation.id, reference: `ps_${allocation.id.replace(/-/g, '')}`,
            amountKobo: result.amountKobo,
          },
        });
        await this.ledger.recordPayoutInitiated(tx, {
          userId: input.userId, amountKobo: result.amountKobo, transferId: transfer.id,
          executionId: execution.id, beneficiaryName: rule.beneficiary!.name,
        });
        transferIds.push(transfer.id);
      }
    }

    const status = executionStatus(statuses);
    const saved = await tx.splitExecution.update({
      where: { id: execution.id },
      data: { status, completedAt: status === 'PENDING' ? null : new Date() },
    });
    return { execution: saved, transferIds };
  }

  private async afterCommit(
    execution: { id: string; userId: string; status: string; allocatedKobo: bigint; remainingKobo: bigint },
    transferIds: string[],
  ) {
    if (execution.status !== 'PENDING') {
      await this.transfers.notifyExecutionFinished(execution);
    }
    for (const id of transferIds) {
      try {
        await this.transfers.dispatch(id);
      } catch (err) {
        console.error(`Dispatch of transfer ${id} failed: ${(err as Error).message}`);
      }
    }
  }
}

export function startOfLagosDay(now = new Date()) {
  const lagos = new Date(now.getTime() + 60 * 60 * 1000);
  lagos.setUTCHours(0, 0, 0, 0);
  return new Date(lagos.getTime() - 60 * 60 * 1000);
}
