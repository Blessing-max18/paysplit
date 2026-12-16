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

/**
 * Which switch, if any, governs emailing a notification type.
 *
 * Anything not listed is account or security mail — a welcome, a verification
 * result, a new sign-in — and is always sent. An alert about someone getting
 * into your account is worthless if it can be turned off.
 */
const EMAIL_SWITCH: Record<string, 'notifySalaryEmail' | 'notifySplitEmail' | 'notifyTransferEmail'> = {
  'salary.received': 'notifySalaryEmail',
  'salary_account.ready': 'notifySalaryEmail',
  'salary.reminder': 'notifySalaryEmail',
  'split.finished': 'notifySplitEmail',
  'transfer.successful': 'notifyTransferEmail',
  'transfer.failed': 'notifyTransferEmail',
};

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export class NotificationsService {
  /** Emails handed to the provider but not yet settled. See `drainEmails`. */
  private readonly inFlight = new Set<Promise<void>>();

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

    const sending = this.sendEmailAsync(input).catch(() => {});
    this.inFlight.add(sending);
    void sending.finally(() => this.inFlight.delete(sending));
  }

  /**
   * Resolves once every email already started has settled.
   *
   * Nothing in the request path waits for this — mail must never hold up a
   * response. It exists so a test can assert that an email was *not* sent,
   * which otherwise can only be guessed at by sleeping.
   */
  async drainEmails() {
    while (this.inFlight.size > 0) {
      await Promise.all([...this.inFlight]);
    }
  }

  private async sendEmailAsync(input: NotifyInput) {
    const user = await this.prisma.user.findUnique({ where: { id: input.userId } });
    if (!user) return;

    // The in-app notification is always recorded; only the email is optional.
    const field = EMAIL_SWITCH[input.type];
    if (field && !user[field]) return;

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
