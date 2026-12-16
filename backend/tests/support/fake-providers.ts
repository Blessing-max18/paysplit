import { randomUUID } from 'crypto';
import {
  Bank,
  PaymentProvider,
  TransferResult,
  VerifiedPayIn,
  VirtualAccount,
} from '../../src/providers/payment.provider';
import { EmailMessage, EmailProvider } from '../../src/providers/email.provider';

/**
 * A payment gateway that lives in memory.
 *
 * It mirrors the parts of HePaid's behaviour the app actually depends on —
 * one virtual account per customer, references that must be unique, pay-ins
 * that can be looked up by reference — so the services under test take the
 * same code paths they do in production, without the network or a key.
 */
export class FakePaymentProvider implements PaymentProvider {
  readonly name = 'fake';

  readonly virtualAccounts = new Map<string, VirtualAccount>();
  readonly payIns = new Map<string, VerifiedPayIn>();
  readonly transfers = new Map<string, TransferResult & { reference: string }>();

  /** Set to make the next createVirtualAccount fail, as the real gateway can. */
  failNextVirtualAccount: string | null = null;
  /** Account numbers that resolveAccount should reject. */
  unresolvableAccounts = new Set<string>();
  /** Set to make every transfer come back FAILED. */
  failTransfers = false;

  private readonly banks: Bank[] = [
    { code: '058', name: 'Zenith Bank' },
    { code: '011', name: 'First Bank of Nigeria' },
    { code: '033', name: 'United Bank for Africa' },
  ];

  async listBanks(): Promise<Bank[]> {
    return this.banks;
  }

  async resolveAccount(bankCode: string, accountNumber: string) {
    if (!this.banks.some((b) => b.code === bankCode)) {
      throw new Error('invalid_bank: Unknown bank code');
    }
    if (this.unresolvableAccounts.has(accountNumber)) {
      throw new Error('invalid_recipient: Invalid account details supplied');
    }
    return { accountName: `Test Account ${accountNumber.slice(-4)}` };
  }

  async createVirtualAccount(input: {
    reference: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
    bvn?: string;
  }): Promise<VirtualAccount> {
    if (this.failNextVirtualAccount) {
      const message = this.failNextVirtualAccount;
      this.failNextVirtualAccount = null;
      throw new Error(message);
    }

    const existing = this.virtualAccounts.get(input.reference);
    if (existing) {
      // The real gateway caps accounts per customer rather than returning the
      // existing one, so reproduce the refusal the recovery path handles.
      throw new Error(
        'gateway_refused: The gateway refused the account: You cannot reserve more than 1 account(s) for a customer.',
      );
    }

    const account: VirtualAccount = {
      providerRef: input.reference,
      accountNumber: String(Math.floor(1_000_000_000 + Math.random() * 8_999_999_999)),
      accountName: `${input.firstName} ${input.lastName} PaySplit`,
      bankName: 'Fake Test Bank',
    };
    this.virtualAccounts.set(input.reference, account);
    return account;
  }

  async findVirtualAccountByReference(reference: string): Promise<VirtualAccount | null> {
    return this.virtualAccounts.get(reference) ?? null;
  }

  async verifyPayIn(providerRef: string): Promise<VerifiedPayIn> {
    const found = this.payIns.get(providerRef);
    if (!found) throw new Error('not_found: No such transaction');
    return found;
  }

  async findPayInByReference(reference: string): Promise<VerifiedPayIn | null> {
    return this.payIns.get(reference) ?? null;
  }

  async createTestPayIn(input: { reference: string; amountKobo: bigint; email: string }) {
    // The real gateway settles asynchronously; here it is immediately findable,
    // which is what the confirmation job polls for.
    this.payIns.set(input.reference, {
      providerRef: input.reference,
      amountKobo: input.amountKobo,
      currency: 'NGN',
      successful: true,
      accountRef: input.reference,
      customerEmail: input.email,
      paidAt: new Date(),
    });
  }

  async transfer(input: {
    reference: string;
    amountKobo: bigint;
    bankCode: string;
    accountNumber: string;
    narration: string;
  }): Promise<TransferResult> {
    const existing = this.transfers.get(input.reference);
    if (existing) return existing;

    const result = {
      reference: input.reference,
      providerId: randomUUID(),
      status: (this.failTransfers ? 'FAILED' : 'SUCCESS') as TransferResult['status'],
      reason: this.failTransfers ? 'Test failure' : undefined,
    };
    this.transfers.set(input.reference, result);
    return result;
  }

  async getTransfer(providerId: string): Promise<TransferResult> {
    for (const t of this.transfers.values()) {
      if (t.providerId === providerId) return t;
    }
    throw new Error('not_found: No such transfer');
  }

  async findTransferByReference(reference: string): Promise<TransferResult | null> {
    return this.transfers.get(reference) ?? null;
  }

  isValidWebhook(): boolean {
    return true;
  }
}

/** Captures mail instead of sending it, so tests can read verification codes. */
export class FakeEmailProvider implements EmailProvider {
  readonly name = 'fake';
  readonly sent: EmailMessage[] = [];

  async send(message: EmailMessage) {
    this.sent.push(message);
  }

  /** The most recent mail to an address, newest first. */
  lastTo(email: string): EmailMessage | undefined {
    return [...this.sent].reverse().find((m) => m.to === email);
  }

  reset() {
    this.sent.length = 0;
  }
}
