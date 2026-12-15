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
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }

  async send(message: EmailMessage): Promise<void> {
    const from = `"${this.config.EMAIL_FROM_NAME}" <${this.config.EMAIL_FROM}>`;
    logger.info(`Sending email from=${from} to=${message.to} subject="${message.subject}"`);
    try {
      const info = await this.transporter.sendMail({
        from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });
      logger.info(`Email sent: messageId=${info.messageId} response=${info.response}`);
    } catch (err) {
      logger.error(`Email send FAILED from=${from} to=${message.to}: ${(err as Error).message}`);
      throw new Error(`Email send failed: ${(err as Error).message}`);
    }
  }
}
