import 'dotenv/config';
import './lib/bigint-json';
import { validateEnv } from './config/env';

validateEnv(process.env as Record<string, unknown>);

import { createContainer } from './container';
import { createApp } from './app';
import { errorHandler } from './middleware/error-handler';
import { authenticate, requireAdmin } from './middleware/auth.middleware';
import { JobsRunner } from './jobs';
import { bootstrapAdmin } from './lib/bootstrap-admin';

const container = createContainer();
const app = createApp(container);

/**
 * Sends a test email to the signed-in administrator, for checking mail from the
 * deployment itself.
 *
 * It was open to anyone and took the destination from the query string, which
 * made the live API a mail relay for whoever found it: enough requests and the
 * sending quota is gone and the domain's reputation with it. It now needs an
 * admin session and can only ever reach that admin's own mailbox.
 */
app.get('/debug/test-email', authenticate(container.env), requireAdmin, async (req, res) => {
  const to = req.user!.email;
  const port = req.query.port ? Number(req.query.port) : undefined;
  if (port) {
    const nodemailer = await import('nodemailer');
    const transporter = nodemailer.createTransport({
      host: container.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: container.env.SMTP_USER, pass: container.env.SMTP_PASS },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    const start = Date.now();
    try {
      const info = await transporter.sendMail({
        from: `"${container.env.EMAIL_FROM_NAME}" <${container.env.EMAIL_FROM}>`,
        to, subject: `PaySplit Port ${port} Test`, text: `SMTP port ${port} test`, html: `<p>SMTP port <b>${port}</b> works!</p>`,
      });
      return res.json({ ok: true, ms: Date.now() - start, port, messageId: info.messageId, response: info.response });
    } catch (err) {
      return res.json({ ok: false, ms: Date.now() - start, port, error: (err as Error).message });
    }
  }
  const start = Date.now();
  try {
    await container.emailProvider.send({
      to,
      subject: 'PaySplit SMTP Test',
      text: 'If you see this, SMTP works from Render.',
      html: '<p>If you see this, <b>SMTP works from Render</b>.</p>',
      idempotencyKey: `test:${Date.now()}`,
    });
    res.json({ ok: true, ms: Date.now() - start, to, from: container.env.EMAIL_FROM, host: container.env.SMTP_HOST, port: container.env.SMTP_PORT });
  } catch (err) {
    res.json({ ok: false, ms: Date.now() - start, error: (err as Error).message, to, from: container.env.EMAIL_FROM, host: container.env.SMTP_HOST, port: container.env.SMTP_PORT });
  }
});

// Re-registered after the debug route so it still catches that route's errors.
app.use(errorHandler);

const PORT = container.env.PORT;
app.listen(PORT, () => {
  console.log(`PaySplit API running on port ${PORT}`);
  new JobsRunner(container).start();
  bootstrapAdmin(container.prisma, container.env).catch((err) => {
    console.error(`Starting administrator not created: ${(err as Error).message}`);
  });
});

export default app;
