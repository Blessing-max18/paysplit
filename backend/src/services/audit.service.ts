import { Prisma, PrismaClient } from '@prisma/client';

export type AuditEntry = {
  action: string;
  actorId?: string | null;
  entityType?: string;
  entityId?: string;
  ip?: string;
  metadata?: Prisma.InputJsonValue;
};

export class AuditService {
  constructor(private readonly prisma: PrismaClient) {}

  async log(
    entry: AuditEntry,
    db: Prisma.TransactionClient | PrismaClient = this.prisma,
  ) {
    await db.auditLog.create({
      data: {
        action: entry.action,
        actorId: entry.actorId ?? null,
        entityType: entry.entityType,
        entityId: entry.entityId,
        ip: entry.ip,
        metadata: entry.metadata,
      },
    });
  }
}
