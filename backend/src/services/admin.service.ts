import { presentRuleSummary } from './rules.service';
import { Prisma, PrismaClient } from '@prisma/client';
import { AuditService } from './audit.service';
import { maskTail } from '../lib/crypto';
import { LedgerService } from './ledger.service';
import { PaymentProvider } from '../providers/payment.provider';
import { BadGatewayError, BadRequestError, NotFoundError } from '../lib/errors';

const PAGE = 20;

function payInEligibility(user: { kycStatus: string; role: string; salaryAccount: unknown }) {
  if (user.role !== 'USER') return { eligible: false, reason: 'Admin accounts cannot receive salary' };
  if (user.kycStatus !== 'APPROVED') return { eligible: false, reason: 'Identity verification is not approved' };
  if (!user.salaryAccount) return { eligible: false, reason: 'No salary account has been created yet' };
  return { eligible: true, reason: null };
}

export class AdminService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly ledger: LedgerService,
    private readonly audit: AuditService,
    private readonly payments: PaymentProvider,
  ) {}

  async stats() {
    const [total, verified, live, test] = await Promise.all([
      this.prisma.user.count({ where: { role: 'USER' } }),
      this.prisma.user.count({ where: { role: 'USER', kycStatus: 'APPROVED' } }),
      this.prisma.salaryPayment.aggregate({ where: { isTest: false }, _sum: { amountKobo: true }, _count: true }),
      this.prisma.salaryPayment.aggregate({ where: { isTest: true }, _sum: { amountKobo: true }, _count: true }),
    ]);
    return {
      totalUsers: total, verifiedUsers: verified, unverifiedUsers: total - verified,
      totalSalaryPaidKobo: live._sum.amountKobo ?? 0n, salaryPaymentsCount: live._count,
      testPayInsKobo: test._sum.amountKobo ?? 0n, testPayInsCount: test._count,
    };
  }

  async users(query: { q?: string; cursor?: string }) {
    const where: Prisma.UserWhereInput = { role: 'USER' };
    if (query.q) {
      where.OR = [
        { email: { contains: query.q, mode: 'insensitive' } },
        { firstName: { contains: query.q, mode: 'insensitive' } },
        { lastName: { contains: query.q, mode: 'insensitive' } },
      ];
    }
    const users = await this.prisma.user.findMany({
      where, include: { salaryAccount: { select: { id: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: PAGE,
      ...(query.cursor ? { skip: 1, cursor: { id: query.cursor } } : {}),
    });
    const items = users.map((u) => ({
      id: u.id, email: u.email, name: `${u.firstName} ${u.lastName}`,
      emailVerified: !!u.emailVerifiedAt, kycStatus: u.kycStatus,
      hasSalaryAccount: !!u.salaryAccount, payIn: payInEligibility(u), createdAt: u.createdAt,
    }));
    return { items, nextCursor: items.length === PAGE ? items[items.length - 1].id : null };
  }

  async user(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        salaryAccount: true,
        wallets: { where: { deletedAt: null }, include: { rule: true } },
        beneficiaries: { where: { deletedAt: null }, include: { rule: true } },
        rules: { orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }] },
        salaryPayments: { orderBy: { receivedAt: 'desc' }, take: 20 },
        executions: { orderBy: { createdAt: 'desc' }, take: 20, include: { allocations: true } },
      },
    });
    if (!user) throw new NotFoundError('User not found');

    const salaryLedger = await this.ledger.salary(this.prisma, user.id);
    const wallets = await Promise.all(
      user.wallets.map(async (w) => ({
        id: w.id, name: w.name, category: w.category, targetKobo: w.targetKobo,
        balanceKobo: await this.ledger.balance(this.prisma, await this.ledger.wallet(this.prisma, user.id, w.id)),
        rule: presentRuleSummary(w.rule),
      })),
    );

    return {
      profile: {
        id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName,
        phone: user.phone ? maskTail(user.phone) : null, country: user.country,
        salaryDay: user.salaryDay, emailVerified: !!user.emailVerifiedAt,
        kycStatus: user.kycStatus, createdAt: user.createdAt,
      },
      salaryAccount: user.salaryAccount
        ? { ...user.salaryAccount, availableBalanceKobo: await this.ledger.balance(this.prisma, salaryLedger) }
        : null,
      payIn: { ...payInEligibility(user), activeRules: user.rules.filter((r) => r.status === 'ACTIVE') },
      wallets,
      beneficiaries: user.beneficiaries.map((b) => ({
        id: b.id, name: b.name, category: b.category, bankName: b.bankName,
        accountName: b.accountName, accountNumberMasked: `******${b.accountNumberLast4}`, rule: presentRuleSummary(b.rule),
      })),
      rules: user.rules.map(presentRuleSummary), salaryPayments: user.salaryPayments, executions: user.executions,
    };
  }

  async salaryPayments(query: { userId?: string; isTest?: boolean; from?: string; to?: string; cursor?: string }) {
    const items = await this.prisma.salaryPayment.findMany({
      where: {
        userId: query.userId, isTest: query.isTest,
        receivedAt: { gte: query.from ? new Date(query.from) : undefined, lte: query.to ? new Date(query.to) : undefined },
      },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
        executions: { select: { id: true, status: true, trigger: true } },
      },
      orderBy: [{ receivedAt: 'desc' }, { id: 'desc' }], take: PAGE,
      ...(query.cursor ? { skip: 1, cursor: { id: query.cursor } } : {}),
    });
    return { items, nextCursor: items.length === PAGE ? items[items.length - 1].id : null };
  }

  async salaryPayment(id: string) {
    const payment = await this.prisma.salaryPayment.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
        adminPayIn: true,
        executions: {
          include: {
            allocations: {
              orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
              include: { transfer: { select: { reference: true, status: true, reason: true } } },
            },
          },
        },
      },
    });
    if (!payment) throw new NotFoundError('Salary payment not found');
    return payment;
  }

  async createPayIn(adminId: string, userId: string, amountKobo: number, idempotencyKey: string, ip?: string) {
    const key = `${adminId}:${idempotencyKey}`;
    const existing = await this.prisma.adminPayIn.findUnique({ where: { idempotencyKey: key } });
    if (existing) return this.payIn(existing.id);

    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { salaryAccount: true } });
    if (!user) throw new NotFoundError('User not found');
    const eligibility = payInEligibility(user);
    if (!eligibility.eligible) throw new BadRequestError(eligibility.reason!);

    let payIn;
    try {
      payIn = await this.prisma.adminPayIn.create({
        data: { adminId, userId, amountKobo: BigInt(amountKobo), idempotencyKey: key },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const first = await this.prisma.adminPayIn.findUniqueOrThrow({ where: { idempotencyKey: key } });
        return this.payIn(first.id);
      }
      throw err;
    }
    await this.audit.log({
      action: 'admin.test_payin_started', actorId: adminId, entityType: 'AdminPayIn',
      entityId: payIn.id, ip, metadata: { userId, amountKobo },
    });

    try {
      await this.payments.createTestPayIn({ reference: `adminpay-${payIn.id}`, amountKobo: payIn.amountKobo, email: user.email });
    } catch (err) {
      const reason = (err as Error).message;
      console.error(`Test pay-in ${payIn.id} failed: ${reason}`);
      await this.prisma.adminPayIn.update({ where: { id: payIn.id }, data: { status: 'FAILED', reason } });
      throw new BadGatewayError(`The provider refused the pay-in: ${reason}`);
    }
    return this.payIn(payIn.id);
  }

  payIns(cursor?: string) {
    return this.prisma.adminPayIn.findMany({
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
        admin: { select: { id: true, email: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: PAGE,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
  }

  async payIn(id: string) {
    const payIn = await this.prisma.adminPayIn.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
        admin: { select: { id: true, email: true } },
        salaryPayment: {
          include: {
            executions: {
              include: {
                allocations: {
                  orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
                  include: { transfer: { select: { reference: true, status: true, reason: true } } },
                },
              },
            },
          },
        },
      },
    });
    if (!payIn) throw new NotFoundError('Pay-in not found');

    const execution = payIn.salaryPayment?.executions[0] ?? null;
    return {
      id: payIn.id, status: payIn.status,
      statusNote: payIn.status === 'REQUESTED' ? 'Waiting for the provider to confirm the payment.'
        : payIn.status === 'FAILED' ? payIn.reason : null,
      user: payIn.user, initiatedBy: payIn.admin,
      amountSubmittedKobo: payIn.amountKobo,
      amountConfirmedKobo: payIn.salaryPayment?.amountKobo ?? null,
      providerReference: payIn.providerRef,
      createdAt: payIn.createdAt, confirmedAt: payIn.confirmedAt,
      split: execution ? {
        id: execution.id, status: execution.status,
        allocatedKobo: execution.allocatedKobo, remainingKobo: execution.remainingKobo,
        allocations: execution.allocations.map((a) => ({
          ruleName: a.ruleName, destinationType: a.destinationType, destinationName: a.destinationName,
          method: a.method, priority: a.priority, requestedKobo: a.requestedKobo, amountKobo: a.amountKobo,
          status: a.status, reason: a.reason ?? a.transfer?.reason ?? null, transferStatus: a.transfer?.status ?? null,
        })),
      } : null,
    };
  }
}
