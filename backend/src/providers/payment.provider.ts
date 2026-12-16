export type Bank = { code: string; name: string };

export type VirtualAccount = {
  providerRef: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
};

export type TransferStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export type TransferResult = {
  providerId: string | null;
  status: TransferStatus;
  reason?: string;
};

export type VerifiedPayIn = {
  providerRef: string;
  amountKobo: bigint;
  currency: string;
  successful: boolean;
  accountRef: string | null;
  customerEmail: string | null;
  paidAt: Date;
};

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
  ) {
    super(message);
  }
}

export interface PaymentProvider {
  readonly name: string;
  listBanks(): Promise<Bank[]>;
  resolveAccount(bankCode: string, accountNumber: string): Promise<{ accountName: string }>;
  createVirtualAccount(input: {
    reference: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
    bvn?: string;
  }): Promise<VirtualAccount>;
  // Lets provisioning recover an account the provider already created for a
  // reference we could not store at the time.
  findVirtualAccountByReference(
    reference: string,
    customerEmail?: string,
  ): Promise<VirtualAccount | null>;
  verifyPayIn(providerRef: string): Promise<VerifiedPayIn>;
  transfer(input: {
    reference: string;
    amountKobo: bigint;
    bankCode: string;
    accountNumber: string;
    narration: string;
  }): Promise<TransferResult>;
  getTransfer(providerId: string): Promise<TransferResult>;
  findTransferByReference(reference: string): Promise<TransferResult | null>;
  isValidWebhook(headers: Record<string, string | string[] | undefined>): boolean;
  createTestPayIn(input: {
    reference: string;
    amountKobo: bigint;
    email: string;
  }): Promise<void>;
  findPayInByReference(reference: string): Promise<VerifiedPayIn | null>;
}
