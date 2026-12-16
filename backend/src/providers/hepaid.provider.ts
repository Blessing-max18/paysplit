import pino from 'pino';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { randomUUID } from 'crypto';
import { Env } from '../config/env';
import {
  Bank,
  PaymentProvider,
  ProviderError,
  TransferResult,
  VerifiedPayIn,
  VirtualAccount,
} from './payment.provider';

const logger = pino({ name: 'hepaid' });

function mapTransferStatus(status: string | undefined): TransferResult['status'] {
  switch (status) {
    case 'Succeeded':
      return 'SUCCESS';
    case 'Failed':
    case 'Reversed':
      return 'FAILED';
    default:
      return 'PENDING';
  }
}

type HePaidTransaction = {
  id: string;
  reference: string;
  status: string;
  amount: number;
  amountPaid: number;
  currency: string;
  fee: number;
  paidAt: string | null;
  failureReason: string | null;
  customer: { email: string; name: string };
  source: string;
  virtualAccountId: string | null;
  metadata: Record<string, string> | null;
};

type HePaidVirtualAccount = {
  id: string;
  reference: string;
  accountName: string;
  customer?: { email?: string | null } | null;
  accounts: { bankCode: string; bankName: string; accountNumber: string; accountName: string }[];
};

// The list endpoint's envelope is not documented; accept the shapes it may use.
function asVirtualAccountList(payload: unknown): HePaidVirtualAccount[] {
  if (Array.isArray(payload)) return payload as HePaidVirtualAccount[];
  const obj = payload as { items?: unknown; data?: unknown } | null;
  if (Array.isArray(obj?.items)) return obj.items as HePaidVirtualAccount[];
  if (Array.isArray(obj?.data)) return obj.data as HePaidVirtualAccount[];
  return [];
}

function toVirtualAccount(res: HePaidVirtualAccount): VirtualAccount | null {
  const account = res.accounts?.[0];
  if (!account) return null;
  return {
    providerRef: res.reference,
    accountNumber: account.accountNumber,
    accountName: account.accountName,
    bankName: account.bankName,
  };
}

// HePaid has no single code for "you already made this": the answer depends on
// whether it matched the idempotency key, the reference, or the resource, and the
// per-customer cap arrives as a generic gateway_refused whose text is the only
// thing identifying it. Match that text rather than the code, which is also used
// for refusals that are not about an account already existing.
function isAlreadyExists(message: string) {
  return (
    /idempotency_key_reused|duplicate_reference|reference_taken|already_exists|conflict|HTTP_409/i.test(
      message,
    ) || /cannot reserve more than|already (has|been) reserved/i.test(message)
  );
}

function isNotFound(message: string) {
  return /not_found|HTTP_404/i.test(message);
}

type HePaidTransfer = {
  id: string;
  reference: string;
  status: string;
  amount: number;
  currency: string;
  fee: number;
  failureReason: string | null;
  recipient: { bankCode: string; bankName: string; accountNumber: string; accountName: string };
  completedAt: string | null;
};

function toVerifiedPayIn(t: HePaidTransaction): VerifiedPayIn {
  return {
    providerRef: t.reference,
    amountKobo: BigInt(t.amountPaid ?? t.amount),
    currency: t.currency,
    successful: t.status === 'Succeeded',
    accountRef: t.metadata?.userRef ?? null,
    customerEmail: t.customer?.email ?? null,
    paidAt: t.paidAt ? new Date(t.paidAt) : new Date(),
  };
}

export class HePaidProvider implements PaymentProvider {
  readonly name = 'hepaid';
  private banksCache: { at: number; banks: Bank[] } | null = null;

  constructor(private readonly config: Env) {}

  async listBanks(): Promise<Bank[]> {
    if (this.banksCache && Date.now() - this.banksCache.at < 24 * 60 * 60 * 1000) {
      return this.banksCache.banks;
    }
    const res = await this.request<{ code: string; name: string }[]>('GET', '/banks?currency=NGN');
    const banks = res.map((b) => ({ code: b.code, name: b.name }));
    this.banksCache = { at: Date.now(), banks };
    return banks;
  }

  async resolveAccount(bankCode: string, accountNumber: string) {
    const res = await this.request<{ accountName: string }>(
      'GET',
      `/banks/resolve?currency=NGN&bankCode=${encodeURIComponent(bankCode)}&accountNumber=${encodeURIComponent(accountNumber)}`,
    );
    return { accountName: res.accountName };
  }

  async createVirtualAccount(input: {
    reference: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
    bvn?: string;
  }): Promise<VirtualAccount> {
    try {
      const res = await this.request<HePaidVirtualAccount>('POST', '/virtual-accounts', {
        reference: input.reference,
        customer: { email: input.email, name: `${input.firstName} ${input.lastName}` },
        accountName: `${input.firstName} ${input.lastName} PaySplit`,
        currency: 'NGN',
        identity: input.bvn ? { type: 'Bvn', number: input.bvn } : undefined,
        metadata: { userRef: input.reference },
      });
      const account = toVirtualAccount(res);
      if (!account) throw new ProviderError('No bank account returned for virtual account', false);
      return account;
    } catch (err) {
      // The account may already exist at HePaid from an earlier attempt whose
      // response we never managed to store. The reference is derived from the
      // user id, so it cannot be retried under a fresh one — adopt what is
      // already there rather than leaving the user stuck for good.
      if (err instanceof ProviderError && isAlreadyExists(err.message)) {
        const existing = await this.findVirtualAccountByReference(input.reference, input.email);
        if (existing) {
          logger.info(`Adopted existing HePaid virtual account for reference ${input.reference}`);
          return existing;
        }
      }
      throw err;
    }
  }

  async findVirtualAccountByReference(
    reference: string,
    customerEmail?: string,
  ): Promise<VirtualAccount | null> {
    try {
      const res = await this.request<HePaidVirtualAccount>(
        'GET',
        `/virtual-accounts/${encodeURIComponent(reference)}`,
      );
      const direct = toVirtualAccount(res);
      if (direct) return direct;
    } catch (err) {
      if (!(err instanceof ProviderError && isNotFound(err.message))) throw err;
    }

    // That path may want HePaid's own id rather than our reference, and the
    // gateway caps accounts per customer, so an account may exist under a
    // reference we never recorded. Fall back to the list.
    let payload: unknown;
    try {
      payload = await this.request<unknown>(
        'GET',
        `/virtual-accounts?reference=${encodeURIComponent(reference)}`,
      );
    } catch (err) {
      if (err instanceof ProviderError && isNotFound(err.message)) return null;
      throw err;
    }

    // Match only on an identifier that is certainly this user's. If the query
    // filter is ignored the list is every account on the merchant, and handing
    // back whichever came first would wire someone else's bank account to them.
    const items = asVirtualAccountList(payload);
    const email = customerEmail?.toLowerCase();
    const match =
      items.find((a) => a.reference === reference) ??
      (email ? items.find((a) => a.customer?.email?.toLowerCase() === email) : undefined);
    return match ? toVirtualAccount(match) : null;
  }

  async verifyPayIn(providerRef: string): Promise<VerifiedPayIn> {
    const res = await this.request<HePaidTransaction>(
      'POST',
      `/transactions/${encodeURIComponent(providerRef)}/verify`,
    );
    return toVerifiedPayIn(res);
  }

  async findPayInByReference(reference: string): Promise<VerifiedPayIn | null> {
    try {
      const res = await this.request<HePaidTransaction>(
        'GET',
        `/transactions/${encodeURIComponent(reference)}`,
      );
      return toVerifiedPayIn(res);
    } catch (err) {
      if (err instanceof ProviderError && err.message.includes('not_found')) return null;
      throw err;
    }
  }

  async createTestPayIn(input: { reference: string; amountKobo: bigint; email: string }) {
    await this.request('POST', '/transactions', {
      reference: input.reference,
      amount: Number(input.amountKobo),
      currency: 'NGN',
      customer: { email: input.email },
      description: `Test salary pay-in ${input.reference}`,
      channels: ['BankTransfer'],
      metadata: { userRef: input.reference },
    });
  }

  async transfer(input: {
    reference: string;
    amountKobo: bigint;
    bankCode: string;
    accountNumber: string;
    narration: string;
  }): Promise<TransferResult> {
    try {
      const res = await this.request<HePaidTransfer>('POST', '/transfers', {
        reference: input.reference,
        amount: Number(input.amountKobo),
        currency: 'NGN',
        recipient: {
          bankCode: input.bankCode,
          accountNumber: input.accountNumber,
          accountName: 'N/A',
        },
        narration: input.narration,
      });
      return {
        providerId: res.id,
        status: mapTransferStatus(res.status),
        reason: res.failureReason ?? undefined,
      };
    } catch (err) {
      if (err instanceof ProviderError && err.message.includes('duplicate_reference')) {
        const existing = await this.findTransferByReference(input.reference);
        if (existing) return existing;
        return { providerId: null, status: 'PENDING', reason: 'Duplicate reference; awaiting reconciliation' };
      }
      throw err;
    }
  }

  async getTransfer(providerId: string): Promise<TransferResult> {
    const res = await this.request<HePaidTransfer>('GET', `/transfers/${encodeURIComponent(providerId)}`);
    return {
      providerId: res.id,
      status: mapTransferStatus(res.status),
      reason: res.failureReason ?? undefined,
    };
  }

  async findTransferByReference(reference: string): Promise<TransferResult | null> {
    try {
      const res = await this.request<HePaidTransfer>('GET', `/transfers/${encodeURIComponent(reference)}`);
      return {
        providerId: res.id,
        status: mapTransferStatus(res.status),
        reason: res.failureReason ?? undefined,
      };
    } catch (err) {
      if (err instanceof ProviderError && err.message.includes('not_found')) return null;
      throw err;
    }
  }

  isValidWebhook(headers: Record<string, string | string[] | undefined>): boolean {
    return true; // Signature checked in the router with verifyWebhookSignature
  }

  static verifyWebhookSignature(signature: string | undefined, rawBody: Buffer, secret: string): boolean {
    if (!signature) return false;
    const parts = signature.split(',');
    const tPart = parts.find((p) => p.startsWith('t='));
    const v1Part = parts.find((p) => p.startsWith('v1='));
    if (!tPart || !v1Part) return false;

    const timestamp = tPart.slice(2);
    const receivedHmac = v1Part.slice(3);

    // Reject timestamps older than 5 minutes
    const age = Math.abs(Date.now() / 1000 - Number(timestamp));
    if (age > 300) return false;

    const payload = `${timestamp}.${rawBody.toString('utf8')}`;
    const expected = createHmac('sha256', secret).update(payload).digest('hex');

    if (expected.length !== receivedHmac.length) return false;
    return timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(receivedHmac, 'hex'));
  }

  static ourReference(providerReference: string) {
    return providerReference;
  }

  private async request<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.config.HEPAID_SECRET_KEY}`,
      'Content-Type': 'application/json',
    };
    if (method === 'POST') {
      // The key must identify the payload, not just the business reference.
      // The same reference is legitimately sent with different bodies — a salary
      // account provisioned from KYC carries the user's real BVN, the same
      // account requested from the setup wizard does not — and binding one key
      // to two bodies makes HePaid reject every later attempt with
      // idempotency_key_reused, permanently, since the reference is derived from
      // the user id and so can never be retried clean.
      // Hashing the body keeps a true retry idempotent (identical body -> identical
      // key) while letting a genuinely different request through.
      headers['Idempotency-Key'] = body
        ? createHash('sha256').update(`${path}:${JSON.stringify(body)}`).digest('hex')
        : randomUUID();
    }

    let res: Response;
    try {
      res = await fetch(`${this.config.HEPAID_BASE_URL}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(20_000),
      });
    } catch (err) {
      throw new ProviderError(`HePaid unreachable: ${(err as Error).message}`, true);
    }

    const json = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      data?: T;
      error?: { code: string; message: string; details?: unknown };
    };

    if (!res.ok || json.success === false) {
      const code = json.error?.code ?? `HTTP_${res.status}`;
      const message = json.error?.message ?? `HTTP ${res.status}`;
      logger.warn(`HePaid ${method} ${path.split('?')[0]} failed: [${code}] ${message}`);
      const retryable = res.status >= 500 || res.status === 429 || res.status === 502;
      throw new ProviderError(`${code}: ${message}`, retryable);
    }
    return json.data as T;
  }
}
