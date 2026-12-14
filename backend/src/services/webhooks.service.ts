import { Prisma, PrismaClient, WebhookEvent } from '@prisma/client';
import { FlutterwaveProvider } from '../providers/flutterwave.provider';
import { PaymentProvider } from '../providers/payment.provider';
import { SalaryService } from './salary.service';
import { TransfersService } from './transfers.service';

export type FlutterwaveEvent = {
  event?: string;
  'event.type'?: string;
  data?: { id?: number | string; status?: string; reference?: string };
};

export const MAX_WEBHOOK_ATTEMPTS = 5;

export class WebhooksService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly salary: SalaryService,
    private readonly transfers: TransfersService,
    private readonly payments: PaymentProvider,
  ) {}

  async receive(body: FlutterwaveEvent) {
    const type = body.event ?? body['event.type'] ?? 'unknown';
    const id = body.data?.id;
    if (id === undefined) return { received: true };

    const eventKey = type === 'transfer.completed'
      ? `transfer:${id}:${body.data?.status}`
      : `charge:${id}`;

    let event: WebhookEvent;
    try {
      event = await this.prisma.webhookEvent.create({
        data: { provider: 'flutterwave', eventKey, eventType: type, payload: body as Prisma.InputJsonValue },
      });
    } catch (err) {
      if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')) throw err;
      event = await this.prisma.webhookEvent.findUniqueOrThrow({
        where: { provider_eventKey: { provider: 'flutterwave', eventKey } },
      });
      if (event.processedAt) return { received: true, duplicate: true };
    }

    await this.process(event);
    return { received: true };
  }

  async process(event: WebhookEvent) {
    const body = event.payload as FlutterwaveEvent;
    try {
      if (event.eventType === 'charge.completed') {
        await this.salary.handlePayIn(String(body.data!.id));
      } else if (event.eventType === 'transfer.completed') {
        await this.handleTransfer(body);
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

  private async handleTransfer(body: FlutterwaveEvent) {
    const reference = FlutterwaveProvider.ourReference(body.data?.reference ?? '');
    const transfer = await this.prisma.transfer.findUnique({ where: { reference } });
    if (!transfer) {
      console.warn(`Transfer webhook for unknown reference ${reference}`);
      return;
    }
    const result = await this.payments.getTransfer(String(body.data!.id));
    await this.transfers.applyResult(transfer.id, result);
  }
}
