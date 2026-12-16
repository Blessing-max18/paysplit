import { presentRuleSummary } from './rules.service';
import { Beneficiary, PrismaClient } from '@prisma/client';
import { Env } from '../config/env';
import { AuditService } from './audit.service';
import { encrypt, maskTail } from '../lib/crypto';
import { PaymentProvider, ProviderError } from '../providers/payment.provider';
import { BadGatewayError, BadRequestError, ConflictError, NotFoundError } from '../lib/errors';

export class BeneficiariesService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly audit: AuditService,
    private readonly config: Env,
    private readonly payments: PaymentProvider,
  ) {}

  listBanks() {
    return this.payments.listBanks();
  }

  async resolve(bankCode: string, accountNumber: string) {
    const bank = await this.findBank(bankCode);
    try {
      const { accountName } = await this.payments.resolveAccount(bankCode, accountNumber);
      return { bankCode, bankName: bank.name, accountNumberMasked: maskTail(accountNumber), accountName };
    } catch (err) {
      if (err instanceof ProviderError && !err.retryable) {
        throw new BadRequestError('We could not verify this account. Check the bank and account number.');
      }
      throw new BadGatewayError('Account lookup is temporarily unavailable. Please try again.');
    }
  }

  async create(userId: string, dto: { name: string; category: string; bankCode: string; accountNumber: string; narration?: string }) {
    const resolved = await this.resolve(dto.bankCode, dto.accountNumber);
    const beneficiary = await this.prisma.beneficiary.create({
      data: {
        userId,
        name: dto.name.trim(),
        category: dto.category as any,
        bankCode: dto.bankCode,
        bankName: resolved.bankName,
        accountNumberEncrypted: encrypt(dto.accountNumber, this.config.ENCRYPTION_KEY),
        accountNumberLast4: dto.accountNumber.slice(-4),
        accountName: resolved.accountName,
        narration: dto.narration,
      },
    });
    await this.audit.log({ action: 'beneficiary.created', actorId: userId, entityType: 'Beneficiary', entityId: beneficiary.id });
    return this.present(beneficiary);
  }

  async list(userId: string) {
    const rows = await this.prisma.beneficiary.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      include: { rule: true },
    });
    return rows.map((b) => ({ ...this.present(b), rule: presentRuleSummary(b.rule) }));
  }

  async detail(userId: string, id: string) {
    const b = await this.findOwned(userId, id);
    const [rule, transfers] = await Promise.all([
      this.prisma.splitRule.findUnique({ where: { beneficiaryId: id } }),
      this.prisma.transfer.findMany({ where: { beneficiaryId: id, userId }, orderBy: { createdAt: 'desc' }, take: 20 }),
    ]);
    return {
      ...this.present(b),
      rule: presentRuleSummary(rule),
      recentTransfers: transfers.map((t) => ({
        id: t.id, reference: t.reference, amountKobo: t.amountKobo,
        status: t.status, reason: t.reason, createdAt: t.createdAt, completedAt: t.completedAt,
      })),
    };
  }

  async update(userId: string, id: string, dto: { name?: string; category?: string; narration?: string; bankCode?: string; accountNumber?: string }) {
    const current = await this.findOwned(userId, id);
    const data: any = { name: dto.name?.trim(), category: dto.category, narration: dto.narration };

    if (dto.bankCode || dto.accountNumber) {
      if (!dto.bankCode || !dto.accountNumber) {
        throw new BadRequestError('Send both bankCode and accountNumber to change bank details');
      }
      await this.assertNoPendingTransfers(id);
      const resolved = await this.resolve(dto.bankCode, dto.accountNumber);
      Object.assign(data, {
        bankCode: dto.bankCode,
        bankName: resolved.bankName,
        accountNumberEncrypted: encrypt(dto.accountNumber, this.config.ENCRYPTION_KEY),
        accountNumberLast4: dto.accountNumber.slice(-4),
        accountName: resolved.accountName,
      });
    }

    const updated = await this.prisma.beneficiary.update({ where: { id: current.id }, data });
    await this.audit.log({
      action: 'beneficiary.updated',
      actorId: userId,
      entityType: 'Beneficiary',
      entityId: id,
      metadata: { bankDetailsChanged: !!dto.accountNumber },
    });
    return this.present(updated);
  }

  async remove(userId: string, id: string) {
    await this.findOwned(userId, id);
    await this.assertNoPendingTransfers(id);
    await this.assertNoRules(id);
    await this.prisma.beneficiary.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.audit.log({ action: 'beneficiary.deleted', actorId: userId, entityType: 'Beneficiary', entityId: id });
  }

  /**
   * A rule pointing here is the user's instruction about where their salary
   * goes. Deleting the recipient used to delete those rules silently, so the
   * next salary split quietly stopped paying someone. Make them say so.
   */
  private async assertNoRules(beneficiaryId: string) {
    const rules = await this.prisma.splitRule.count({ where: { beneficiaryId } });
    if (rules > 0) {
      throw new ConflictError(
        `${rules} ${rules === 1 ? 'split rule sends' : 'split rules send'} money to this recipient. `
        + 'Delete or repoint them first.',
      );
    }
  }

  private async assertNoPendingTransfers(beneficiaryId: string) {
    const pending = await this.prisma.transfer.count({
      where: { beneficiaryId, status: { in: ['PENDING', 'RETRYING'] } },
    });
    if (pending > 0) throw new ConflictError('This beneficiary has a transfer in progress. Try again once it completes.');
  }

  private async findBank(bankCode: string) {
    const banks = await this.payments.listBanks();
    const bank = banks.find((b) => b.code === bankCode);
    if (!bank) throw new BadRequestError('Unknown bank code. Use a code from GET /banks.');
    return bank;
  }

  private async findOwned(userId: string, id: string) {
    const b = await this.prisma.beneficiary.findFirst({ where: { id, userId, deletedAt: null } });
    if (!b) throw new NotFoundError('Beneficiary not found');
    return b;
  }

  private present(b: Beneficiary) {
    return {
      id: b.id, name: b.name, category: b.category, bankCode: b.bankCode, bankName: b.bankName,
      accountNumberMasked: `******${b.accountNumberLast4}`, accountName: b.accountName,
      narration: b.narration, createdAt: b.createdAt,
    };
  }
}
