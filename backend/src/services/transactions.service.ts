import { PrismaClient } from '@prisma/client';

export type TransactionDirection = 'CREDIT' | 'DEBIT';

export type TransactionRow = {
  id: string;
  reference: string;
  description: string;
  category: string;
  direction: TransactionDirection;
  amountKobo: bigint;
  status: string;
  reason: string | null;
  createdAt: Date;
};

const MAX_TAKE = 50;
const MAX_STATEMENT_ROWS = 5_000;

/**
 * The money-in and money-out feed behind the transactions page.
 *
 * Salary arrivals and beneficiary payouts live in separate tables, so a single
 * ordered feed has to merge them. Pages are offset-based rather than
 * cursor-based because the page shows a total and numbered pages: a cursor
 * cannot answer "how many are there" or "jump to page 4".
 */
export class TransactionsService {
  constructor(private readonly prisma: PrismaClient) {}

  async list(userId: string, options: { page?: number; take?: number; q?: string } = {}) {
    const take = Math.min(Math.max(options.take ?? 10, 1), MAX_TAKE);
    const page = Math.max(options.page ?? 1, 1);
    const skip = (page - 1) * take;
    const { payments: paymentWhere, transfers: transferWhere } = searchFilters(userId, options.q);

    const [payments, transfers, paymentCount, transferCount] = await Promise.all([
      // Each side needs everything up to the end of this page, because which
      // rows land on it depends on how the two interleave by date.
      this.prisma.salaryPayment.findMany({
        where: paymentWhere,
        orderBy: { receivedAt: 'desc' },
        take: skip + take,
      }),
      this.prisma.transfer.findMany({
        where: transferWhere,
        include: { beneficiary: { select: { name: true, category: true } } },
        orderBy: { createdAt: 'desc' },
        take: skip + take,
      }),
      this.prisma.salaryPayment.count({ where: paymentWhere }),
      this.prisma.transfer.count({ where: transferWhere }),
    ]);

    const merged = mergeByDate([
      ...payments.map(toPaymentRow),
      ...transfers.map(toTransferRow),
    ]);

    return {
      items: merged.slice(skip, skip + take),
      total: paymentCount + transferCount,
      page,
      pageSize: take,
    };
  }

  /** Every transaction, oldest first, as a CSV statement. */
  async statementCsv(userId: string) {
    const [payments, transfers] = await Promise.all([
      this.prisma.salaryPayment.findMany({
        where: { userId }, orderBy: { receivedAt: 'asc' }, take: MAX_STATEMENT_ROWS,
      }),
      this.prisma.transfer.findMany({
        where: { userId },
        include: { beneficiary: { select: { name: true, category: true } } },
        orderBy: { createdAt: 'asc' },
        take: MAX_STATEMENT_ROWS,
      }),
    ]);

    const rows = mergeByDate([
      ...payments.map(toPaymentRow),
      ...transfers.map(toTransferRow),
    ]).reverse();

    const header = ['Date', 'Reference', 'Description', 'Category', 'Direction', 'Amount (NGN)', 'Status'];
    const body = rows.map((row) => [
      row.createdAt.toISOString(),
      row.reference,
      row.description,
      row.category,
      row.direction === 'CREDIT' ? 'Money in' : 'Money out',
      (Number(row.amountKobo) / 100).toFixed(2),
      row.status,
    ]);

    return [header, ...body].map((cells) => cells.map(csvCell).join(',')).join('\r\n');
  }
}

/**
 * Narrows both sides of the feed by one search term.
 *
 * It matches what a person can actually see in the table: the provider
 * reference, and for a payout the recipient's name. A salary arrival has no
 * recipient, so searching a name correctly returns payouts only.
 */
function searchFilters(userId: string, q?: string) {
  const term = q?.trim();
  if (!term) return { payments: { userId }, transfers: { userId } };

  const like = { contains: term, mode: 'insensitive' as const };
  const matchesSalary = 'salary received'.includes(term.toLowerCase());

  return {
    payments: {
      userId,
      ...(matchesSalary ? {} : { providerRef: like }),
    },
    transfers: {
      userId,
      OR: [{ reference: like }, { beneficiary: { name: like } }],
    },
  };
}

function toPaymentRow(payment: {
  id: string; providerRef: string; amountKobo: bigint; receivedAt: Date; isTest: boolean;
}): TransactionRow {
  return {
    id: payment.id,
    reference: payment.providerRef,
    description: payment.isTest ? 'Salary received (test)' : 'Salary received',
    category: 'Salary',
    direction: 'CREDIT',
    amountKobo: payment.amountKobo,
    status: 'SUCCESS',
    reason: null,
    createdAt: payment.receivedAt,
  };
}

function toTransferRow(transfer: {
  id: string; reference: string; amountKobo: bigint; status: string; reason: string | null;
  createdAt: Date; beneficiary: { name: string; category: string } | null;
}): TransactionRow {
  return {
    id: transfer.id,
    reference: transfer.reference,
    description: transfer.beneficiary?.name ?? 'Payout',
    category: transfer.beneficiary?.category ?? 'Transfer',
    direction: 'DEBIT',
    amountKobo: transfer.amountKobo,
    status: transfer.status,
    reason: transfer.reason,
    createdAt: transfer.createdAt,
  };
}

function mergeByDate(rows: TransactionRow[]) {
  return rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/**
 * Quotes a cell for CSV, and defuses the leading characters spreadsheets treat
 * as the start of a formula — a beneficiary could otherwise be named `=...`.
 */
function csvCell(value: string) {
  const escaped = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${escaped.replace(/"/g, '""')}"`;
}
