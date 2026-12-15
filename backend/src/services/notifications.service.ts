import pino from 'pino';
import { Prisma, PrismaClient } from '@prisma/client';
import { EmailProvider } from '../providers/email.provider';

const logger = pino({ name: 'notifications' });

export type NotifyInput = {
  userId: string;
  type: string;
  title: string;
  body: string;
  dedupeKey: string;
  email?: boolean;
};

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export class NotificationsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly email: EmailProvider,
  ) {}

  async notify(input: NotifyInput) {
    try {
      await this.prisma.notification.create({
        data: {
          userId: input.userId,
          type: input.type,
          title: input.title,
          body: input.body,
          dedupeKey: input.dedupeKey,
        },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        return;
      }
      throw err;
    }

    if (input.email === false) return;

    this.sendEmailAsync(input).catch(() => {});
  }

  private async sendEmailAsync(input: NotifyInput) {
    const user = await this.prisma.user.findUnique({ where: { id: input.userId } });
    if (!user) return;

    try {
      await this.email.send({
        to: user.email,
        subject: `PaySplit: ${input.title}`,
        text: `Hi ${user.firstName},\n\n${input.body}\n\nPaySplit`,
        html: `<p>Hi ${escapeHtml(user.firstName)},</p><p>${escapeHtml(input.body)}</p><p>PaySplit</p>`,
        idempotencyKey: input.dedupeKey,
      });
    } catch (err) {
      logger.warn(`Email for ${input.type} not sent: ${(err as Error).message}`);
    }
  }

  list(userId: string, take = 20, cursor?: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
  }

  async unreadCount(userId: string) {
    return this.prisma.notification.count({
      where: { userId, readAt: null },
    });
  }

  async markRead(userId: string, id: string) {
    await this.prisma.notification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt: new Date() },
    });
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
  }
}
