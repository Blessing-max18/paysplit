import { Prisma, RuleStatus, SplitRule } from '@prisma/client';
import { PrismaClient } from '@prisma/client';
import { AuditService } from './audit.service';
import { assertKycApproved } from '../lib/eligibility';
import { BadRequestError, ConflictError, NotFoundError } from '../lib/errors';
import { AuthUser } from '../types/auth';

type RuleWithDestination = SplitRule & {
  wallet: { id: string; name: string } | null;
  beneficiary: { id: string; name: string } | null;
};

const withDestination = {
  wallet: { select: { id: true, name: true } },
  beneficiary: { select: { id: true, name: true } },
} as const;

export class RulesService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly audit: AuditService,
  ) {}

  async create(userId: string, dto: { name: string; destinationType: 'WALLET' | 'BENEFICIARY'; destinationId: string; priority: number; method: 'FIXED' | 'PERCENT'; amountKobo?: number; percentage?: number }) {
    await this.assertDestinationOwned(userId, dto.destinationType, dto.destinationId);
    const existing = await this.prisma.splitRule.findFirst({
      where: dto.destinationType === 'WALLET'
        ? { walletId: dto.destinationId }
        : { beneficiaryId: dto.destinationId },
    });
    if (existing) {
      throw new ConflictError('This destination already has a rule. Edit that rule instead.');
    }

    const rule = await this.prisma.splitRule.create({
      data: {
        userId,
        name: dto.name.trim(),
        walletId: dto.destinationType === 'WALLET' ? dto.destinationId : null,
        beneficiaryId: dto.destinationType === 'BENEFICIARY' ? dto.destinationId : null,
        priority: dto.priority,
        ...allocationFields(dto.method, dto.amountKobo, dto.percentage),
      },
      include: withDestination,
    });
    await this.audit.log({ action: 'rule.created', actorId: userId, entityType: 'SplitRule', entityId: rule.id, metadata: summary(rule) });
    return present(rule);
  }

  async list(userId: string, status?: RuleStatus) {
    const rules = await this.prisma.splitRule.findMany({
      where: { userId, status },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
      include: withDestination,
    });

    const allocated = await this.allocatedThisMonth(rules.map((r) => r.id));
    return rules.map((rule) => ({
      ...present(rule),
      allocatedThisMonthKobo: allocated.get(rule.id) ?? 0n,
    }));
  }

  /**
   * What each rule has actually moved since the start of this month.
   *
   * A rule's own `amountKobo` cannot answer this: a percentage rule has none,
   * which is why percentage rules used to report ₦0 allocated however much
   * they had moved. Only SUCCESS counts — a skipped or failed allocation moved
   * nothing, whatever it asked for.
   */
  private async allocatedThisMonth(ruleIds: string[]) {
    if (ruleIds.length === 0) return new Map<string, bigint>();

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const sums = await this.prisma.allocation.groupBy({
      by: ['ruleId'],
      where: { ruleId: { in: ruleIds }, status: 'SUCCESS', createdAt: { gte: monthStart } },
      _sum: { amountKobo: true },
    });

    return new Map(
      sums
        .filter((row): row is typeof row & { ruleId: string } => row.ruleId !== null)
        .map((row) => [row.ruleId, row._sum.amountKobo ?? 0n]),
    );
  }

  async detail(userId: string, id: string) {
    const rule = await this.findOwned(userId, id);
    const history = await this.prisma.allocation.findMany({
      where: { ruleId: id },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: { execution: { select: { id: true, trigger: true, createdAt: true } } },
    });
    return { ...present(rule), history };
  }

  async update(user: AuthUser, id: string, dto: { name?: string; priority?: number; method?: 'FIXED' | 'PERCENT'; amountKobo?: number; percentage?: number }) {
    const rule = await this.findOwned(user.id, id);
    const method = dto.method ?? rule.method;
    const data: Prisma.SplitRuleUpdateInput = { name: dto.name?.trim(), priority: dto.priority };

    if (dto.method || dto.amountKobo !== undefined || dto.percentage !== undefined) {
      const amount = dto.amountKobo ?? (method === rule.method && rule.amountKobo ? Number(rule.amountKobo) : undefined);
      const percent = dto.percentage ?? (method === rule.method && rule.percentBps ? rule.percentBps / 100 : undefined);
      Object.assign(data, allocationFields(method, amount, percent));
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.splitRule.update({ where: { id }, data, include: withDestination });
      if (saved.status === 'ACTIVE') {
        assertKycApproved(user);
        await assertPercentTotal(tx, user.id);
      }
      return saved;
    });
    await this.audit.log({ action: 'rule.updated', actorId: user.id, entityType: 'SplitRule', entityId: id, metadata: { before: summary(rule), after: summary(updated) } });
    return present(updated);
  }

  async activate(user: AuthUser, id: string) {
    assertKycApproved(user);
    const rule = await this.findOwned(user.id, id);
    await this.assertDestinationOwned(user.id, rule.walletId ? 'WALLET' : 'BENEFICIARY', (rule.walletId ?? rule.beneficiaryId)!);

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.splitRule.update({ where: { id }, data: { status: 'ACTIVE' }, include: withDestination });
      await assertPercentTotal(tx, user.id);
      return saved;
    });
    await this.audit.log({ action: 'rule.activated', actorId: user.id, entityType: 'SplitRule', entityId: id });
    return present(updated);
  }

  async pause(userId: string, id: string) {
    await this.findOwned(userId, id);
    const updated = await this.prisma.splitRule.update({ where: { id }, data: { status: 'PAUSED' }, include: withDestination });
    await this.audit.log({ action: 'rule.paused', actorId: userId, entityType: 'SplitRule', entityId: id });
    return present(updated);
  }

  async remove(userId: string, id: string) {
    const rule = await this.findOwned(userId, id);
    await this.prisma.splitRule.delete({ where: { id } });
    await this.audit.log({ action: 'rule.deleted', actorId: userId, entityType: 'SplitRule', entityId: id, metadata: summary(rule) });
  }

  private async findOwned(userId: string, id: string): Promise<RuleWithDestination> {
    const rule = await this.prisma.splitRule.findFirst({ where: { id, userId }, include: withDestination });
    if (!rule) throw new NotFoundError('Rule not found');
    return rule;
  }

  private async assertDestinationOwned(userId: string, type: 'WALLET' | 'BENEFICIARY', id: string) {
    const found = type === 'WALLET'
      ? await this.prisma.wallet.findFirst({ where: { id, userId, deletedAt: null } })
      : await this.prisma.beneficiary.findFirst({ where: { id, userId, deletedAt: null } });
    if (!found) throw new NotFoundError(`${type === 'WALLET' ? 'Wallet' : 'Beneficiary'} not found`);
  }
}

function allocationFields(method: 'FIXED' | 'PERCENT', amountKobo?: number, percentage?: number) {
  if (method === 'FIXED') {
    if (!amountKobo) throw new BadRequestError('amountKobo is required for a FIXED rule');
    return { method, amountKobo: BigInt(amountKobo), percentBps: null };
  }
  if (!percentage) throw new BadRequestError('percentage is required for a PERCENT rule');
  return { method, percentBps: Math.round(percentage * 100), amountKobo: null };
}

async function assertPercentTotal(tx: Prisma.TransactionClient, userId: string) {
  const total = await tx.splitRule.aggregate({
    where: { userId, status: 'ACTIVE', method: 'PERCENT' },
    _sum: { percentBps: true },
  });
  if ((total._sum.percentBps ?? 0) > 10000) {
    throw new BadRequestError('Your active percentage rules would add up to more than 100% of your salary.');
  }
}

function summary(rule: SplitRule) {
  return {
    method: rule.method, amountKobo: rule.amountKobo ? Number(rule.amountKobo) : null,
    percentage: rule.percentBps ? rule.percentBps / 100 : null, priority: rule.priority, status: rule.status,
  };
}

/**
 * A rule as it appears attached to its destination (a wallet, a beneficiary, or
 * the admin view of a user), where the destination is already known.
 *
 * Use this anywhere a rule is embedded. Returning the database row directly
 * exposes percentBps, while every other endpoint returns percentage — and a
 * client reading `percentage` off the raw row silently renders 0%.
 */
export function presentRuleSummary(rule: SplitRule | null | undefined) {
  if (!rule) return null;
  return {
    id: rule.id,
    name: rule.name,
    method: rule.method,
    amountKobo: rule.amountKobo,
    percentage: rule.percentBps != null ? rule.percentBps / 100 : null,
    priority: rule.priority,
    status: rule.status,
    createdAt: rule.createdAt,
    updatedAt: rule.updatedAt,
  };
}

function present(rule: RuleWithDestination) {
  return {
    id: rule.id, name: rule.name,
    destinationType: rule.walletId ? 'WALLET' : 'BENEFICIARY',
    destination: rule.wallet ?? rule.beneficiary,
    method: rule.method, amountKobo: rule.amountKobo,
    percentage: rule.percentBps != null ? rule.percentBps / 100 : null,
    priority: rule.priority, status: rule.status,
    createdAt: rule.createdAt, updatedAt: rule.updatedAt,
  };
}
