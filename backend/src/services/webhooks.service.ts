import { Prisma, PrismaClient, WebhookEvent } from '@prisma/client';
import { HePaidProvider } from '../providers/hepaid.provider';
import { PaymentProvider } from '../providers/payment.provider';
import { SalaryService } from './salary.service';
import { TransfersService } from './transfers.service';

// HePaid webhook event shape
export type HePaidWebhookEvent = {
  id: string;
  type: string;
  mode: string;
  createdAt: string;
  data: Record<string, any>;
};

export const MAX_WEBHOOK_ATTEMPTS = 5;

export class WebhooksService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly salary: SalaryService,
    private readonly transfers: TransfersService,
    private readonly payments: PaymentProvider,
  ) {}

  async receive(body: HePaidWebhookEvent) {
    const type = body.type ?? 'unknown';
    const eventId = body.id;
    if (!eventId) return { received: true };

    // Use HePaid's event id as the dedup key
    const eventKey = `${type}:${eventId}`;

    let event: WebhookEvent;
    try {
      event = await this.prisma.webhookEvent.create({
        data: { provider: 'hepaid', eventKey, eventType: type, payload: body as Prisma.InputJsonValue },
      });
    } catch (err) {
      if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')) throw err;
      event = await this.prisma.webhookEvent.findUniqueOrThrow({
        where: { provider_eventKey: { provider: 'hepaid', eventKey } },
      });
      if (event.processedAt) return { received: true, duplicate: true };
    }

    await this.process(event);
    return { received: true };
  }

  async process(event: WebhookEvent) {
    const body = event.payload as unknown as HePaidWebhookEvent;
    try {
      switch (event.eventType) {
        case 'payment.succeeded':
        case 'virtual_account.credited': {
          // For virtual_account.credited, the transaction is in data.transaction
          const txRef = body.data.transaction?.reference ?? body.data.reference;
          if (txRef) await this.salary.handlePayIn(txRef);
          break;
        }
        case 'transfer.succeeded':
        case 'transfer.failed':
        case 'transfer.reversed': {
          await this.handleTransfer(body);
          break;
        }
      }
      await this.prisma.webhookEvent.update({
        where: { id: event.id },
        data: { processedAt: new Date(), error: null, attempts: { increment: 1 } },
      });
      return true;
    } catch (err) {
      console.error(`Webhook ${event.eventKey} failed: ${(err as Error).message}`);
      await this.prisma.webhookEvent.update({
        where: { id: event.id },
        data: { error: (err as Error).message, attempts: { increment: 1 } },
      });
      return false;
    }
  }

  private async handleTransfer(body: HePaidWebhookEvent) {
    const reference = HePaidProvider.ourReference(body.data.reference ?? '');
    const transfer = await this.prisma.transfer.findUnique({ where: { reference } });
    if (!transfer) {
      console.warn(`Transfer webhook for unknown reference ${reference}`);
      return;
    }
    // Verify with the provider rather than trusting the webhook body
    const result = await this.payments.getTransfer(body.data.reference ?? body.data.id);
    await this.transfers.applyResult(transfer.id, result);
  }
}
