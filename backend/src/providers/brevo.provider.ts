import pino from 'pino';
import { Env } from '../config/env';
import { EmailMessage, EmailProvider } from './email.provider';

const logger = pino({ name: 'brevo' });

export class BrevoEmailProvider implements EmailProvider {
  constructor(private readonly config: Env) {}

  async send(message: EmailMessage): Promise<void> {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': this.config.BREVO_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name: this.config.EMAIL_FROM_NAME,
          email: this.config.EMAIL_FROM,
        },
        to: [{ email: message.to }],
        subject: message.subject,
        htmlContent: message.html,
        textContent: message.text,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      logger.error(`Brevo rejected email "${message.subject}": ${res.status} ${body}`);
      throw new Error(`Email send failed with status ${res.status}`);
    }
  }
}
