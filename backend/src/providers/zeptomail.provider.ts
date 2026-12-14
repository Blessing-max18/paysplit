import pino from 'pino';
import * as nodemailer from 'nodemailer';
import { Env } from '../config/env';
import { EmailMessage, EmailProvider } from './email.provider';

const logger = pino({ name: 'zeptomail' });

export class ZeptoMailProvider implements EmailProvider {
  private readonly transporter: ReturnType<typeof nodemailer.createTransport>;

  constructor(private readonly config: Env) {
    this.transporter = nodemailer.createTransport({
      host: config.SMTP_HOST,
      port: config.SMTP_PORT,
      secure: config.SMTP_PORT === 465,
      auth: {
        user: config.SMTP_USER,
        pass: config.SMTP_PASS,
      },
    });
  }

  async send(message: EmailMessage): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: `"${this.config.EMAIL_FROM_NAME}" <${this.config.EMAIL_FROM}>`,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });
    } catch (err) {
      logger.error(`ZeptoMail rejected email "${message.subject}": ${(err as Error).message}`);
      throw new Error(`Email send failed: ${(err as Error).message}`);
    }
  }
}
