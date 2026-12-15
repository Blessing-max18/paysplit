import { Resend } from 'resend';
import { Env } from '../config/env';
import { EmailMessage, EmailProvider } from './email.provider';

export class ResendProvider implements EmailProvider {
  private readonly client: Resend;
  private readonly from: string;

  constructor(config: Env) {
    this.client = new Resend(config.RESEND_API_KEY);
    this.from = `${config.EMAIL_FROM_NAME} <${config.EMAIL_FROM}>`;
  }

  async send(message: EmailMessage): Promise<void> {
    console.log(`[RESEND] Sending email to=${message.to} subject="${message.subject}"`);
    const { error } = await this.client.emails.send({
      from: this.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    if (error) {
      console.error(`[RESEND] FAILED to=${message.to}: ${error.message}`);
      throw new Error(`Email send failed: ${error.message}`);
    }
    console.log(`[RESEND] Sent successfully to=${message.to}`);
  }
}
