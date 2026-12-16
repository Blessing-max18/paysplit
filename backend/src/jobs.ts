import cron from 'node-cron';
import { PrismaClient } from '@prisma/client';
import { Env } from './config/env';
import { ExecutionsService } from './services/executions.service';
import { TransfersService } from './services/transfers.service';
import { WebhooksService, MAX_WEBHOOK_ATTEMPTS } from './services/webhooks.service';
import { SalaryService } from './services/salary.service';
import { NotificationsService } from './services/notifications.service';
import { PaymentProvider } from './providers/payment.provider';
import { Container } from './container';

export const MAX_TRANSFER_ATTEMPTS = 5;
const MINUTE = 60_000;

export class JobsRunner {
  private readonly running = new Set<string>();

  constructor(private readonly c: Container) {}

  start() {
    if (this.c.env.NODE_ENV === 'test') return;

    cron.schedule('* * * * *', () => {
      this.once('reconcile', async () => {
        await this.reconcileTransfers();
        await this.confirmTestPayIns();
      });
    });

    cron.schedule('*/5 * * * *', () => {
      this.once('catch-up', async () => {
        await this.retryWebhooks();
        await this.catchUpSalarySplits();
      });
    });

    cron.schedule('0 9 * * *', () => {
      this.once('reminders', () => this.sendSalaryReminders());
    }, { timezone: 'Africa/Lagos' });

    console.log('Background jobs started');
  }

  /**
   * Finishes test pay-ins that are still waiting on the provider.
   *
   * Nothing creates those any more — a test salary is credited the moment the
   * admin sends it — but rows made before that change are still sitting at
   * REQUESTED in deployed databases, and this is what clears them.
   */
  async confirmTestPayIns(olderThanMs = 20_000) {
    const due = await this.c.prisma.adminPayIn.findMany({
      where: { status: 'REQUESTED', createdAt: { lt: new Date(Date.now() - olderThanMs) } },
      orderBy: { createdAt: 'asc' }, take: 20,
    });
    for (const payIn of due) {
      try {
        const found = await this.c.paymentProvider.findPayInByReference(`adminpay-${payIn.id}`);
        if (found?.successful) {
          await this.c.salary.recordPayIn(found);
        } else if (Date.now() - payIn.createdAt.getTime() > 60 * MINUTE) {
          await this.c.prisma.adminPayIn.updateMany({
            where: { id: payIn.id, status: 'REQUESTED' },
            data: { status: 'FAILED', reason: 'The provider did not confirm the payment within an hour' },
          });
        }
      } catch (err) {
        console.warn(`Confirming test pay-in ${payIn.id} failed: ${(err as Error).message}`);
      }
    }
    return due.length;
  }

  async reconcileTransfers(olderThanMs = 2 * MINUTE) {
    const due = await this.c.prisma.transfer.findMany({
      where: { status: { in: ['PENDING', 'RETRYING'] }, updatedAt: { lt: new Date(Date.now() - olderThanMs) } },
      orderBy: { updatedAt: 'asc' }, take: 50,
    });
    for (const transfer of due) {
      try {
        const found = await this.c.paymentProvider.findTransferByReference(transfer.reference);
        if (found) {
          await this.c.transfers.applyResult(transfer.id, found);
        } else if (transfer.attempts >= MAX_TRANSFER_ATTEMPTS) {
          await this.c.transfers.fail(transfer.id, `Could not be sent after ${transfer.attempts} attempts`);
        } else {
          await this.c.transfers.dispatch(transfer.id);
        }
      } catch (err) {
        console.warn(`Reconcile of transfer ${transfer.id} failed: ${(err as Error).message}`);
      }
    }
    return due.length;
  }

  async catchUpSalarySplits(olderThanMs = 2 * MINUTE) {
    const now = Date.now();
    const due = await this.c.prisma.salaryPayment.findMany({
      where: {
        autoSplitCheckedAt: null,
        createdAt: { lt: new Date(now - olderThanMs), gt: new Date(now - 7 * 24 * 60 * MINUTE) },
        user: { kycStatus: 'APPROVED' },
      },
      orderBy: { createdAt: 'asc' }, take: 20,
    });
    for (const payment of due) {
      try {
        await this.c.executions.runAuto(payment.id);
      } catch (err) {
        console.warn(`Catch-up split for payment ${payment.id} failed: ${(err as Error).message}`);
      }
    }
    return due.length;
  }

  async retryWebhooks(olderThanMs = MINUTE) {
    const due = await this.c.prisma.webhookEvent.findMany({
      where: { processedAt: null, attempts: { lt: MAX_WEBHOOK_ATTEMPTS }, createdAt: { lt: new Date(Date.now() - olderThanMs) } },
      orderBy: { createdAt: 'asc' }, take: 50,
    });
    for (const event of due) {
      await this.c.webhooks.process(event);
    }
    return due.length;
  }

  async sendSalaryReminders(now = new Date()) {
    const tomorrow = new Date(now.getTime() + 60 * MINUTE + 24 * 60 * MINUTE);
    const day = tomorrow.getUTCDate();
    const lastDayOfMonth = new Date(Date.UTC(tomorrow.getUTCFullYear(), tomorrow.getUTCMonth() + 1, 0)).getUTCDate();
    const dateKey = tomorrow.toISOString().slice(0, 10);

    const users = await this.c.prisma.user.findMany({
      where: { kycStatus: 'APPROVED', salaryDay: day === lastDayOfMonth ? { gte: day } : day },
      include: { rules: { where: { status: 'ACTIVE' }, select: { id: true } } },
    });

    for (const user of users) {
      const count = user.rules.length;
      await this.c.notifications.notify({
        userId: user.id, type: 'salary.reminder', title: 'Salary expected tomorrow',
        body: count > 0
          ? `Your salary is expected tomorrow. ${count} active split rule${count === 1 ? '' : 's'} will run as soon as it arrives.`
          : 'Your salary is expected tomorrow. You have no active split rules, so it will stay in your salary account.',
        dedupeKey: `salary-reminder:${user.id}:${dateKey}`,
      });
    }
    return users.length;
  }

  private async once(name: string, job: () => Promise<unknown>) {
    if (this.running.has(name)) return;
    this.running.add(name);
    try {
      await job();
    } catch (err) {
      console.error(`Job ${name} failed: ${(err as Error).message}`);
    } finally {
      this.running.delete(name);
    }
  }
}
