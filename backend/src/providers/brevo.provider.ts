import { Env } from '../config/env';
import { EmailMessage, EmailProvider } from './email.provider';

export class BrevoProvider implements EmailProvider {
  private readonly apiKey: string;
  private readonly senderEmail: string;
  private readonly senderName: string;

  constructor(config: Env) {
    this.apiKey = config.BREVO_API_KEY;
    this.senderEmail = config.EMAIL_FROM;
    this.senderName = config.EMAIL_FROM_NAME;
  }

  async send(message: EmailMessage): Promise<void> {
    console.log(`[BREVO] Sending email to=${message.to} subject="${message.subject}"`);
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': this.apiKey,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: this.senderName, email: this.senderEmail },
        to: [{ email: message.to }],
        subject: message.subject,
        htmlContent: message.html,
        textContent: message.text,
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error(`[BREVO] FAILED status=${res.status} body=${body}`);
      throw new Error(`Brevo email failed (${res.status}): ${body}`);
    }
    console.log(`[BREVO] Sent successfully to=${message.to}`);
  }
}
