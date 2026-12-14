import { Prisma } from '@prisma/client';
import { NotFoundError } from './errors';

export async function lockSalaryAccount(
  tx: Prisma.TransactionClient,
  userId: string,
) {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM "SalaryAccount" WHERE "userId" = ${userId} FOR UPDATE`;
  if (rows.length === 0) {
    throw new NotFoundError('You do not have a salary account yet.');
  }
}
