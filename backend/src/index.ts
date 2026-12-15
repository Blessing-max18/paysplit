import 'dotenv/config';
import './lib/bigint-json';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { validateEnv } from './config/env';
import { createContainer } from './container';
import { errorHandler } from './middleware/error-handler';

validateEnv(process.env as Record<string, unknown>);

import { authRouter } from './routes/auth.router';
import { kycRouter } from './routes/kyc.router';
import { accountsRouter } from './routes/accounts.router';
import { walletsRouter } from './routes/wallets.router';
import { beneficiariesRouter } from './routes/beneficiaries.router';
import { rulesRouter } from './routes/rules.router';
import { splitsRouter } from './routes/splits.router';
import { webhooksRouter } from './routes/webhooks.router';
import { notificationsRouter } from './routes/notifications.router';
import { dashboardRouter } from './routes/dashboard.router';
import { transactionsRouter } from './routes/transactions.router';
import { adminRouter } from './routes/admin.router';
import { JobsRunner } from './jobs';

const container = createContainer();
const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({
  origin: (origin, cb) => cb(null, true),
  credentials: true,
}));
app.use(express.json({ limit: '2mb' }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/signup', authLimiter);
app.use('/api/v1/auth/forgot-password', authLimiter);

const v1 = express.Router();
v1.use('/auth', authRouter(container));
v1.use('/kyc', kycRouter(container));
v1.use('/salary-account', accountsRouter(container));
v1.use('/wallets', walletsRouter(container));
v1.use('/beneficiaries', beneficiariesRouter(container));
v1.use('/rules', rulesRouter(container));
v1.use('/splits', splitsRouter(container));
v1.use('/webhooks', webhooksRouter(container));
v1.use('/notifications', notificationsRouter(container));
v1.use('/dashboard', dashboardRouter(container));
v1.use('/transactions', transactionsRouter(container));
v1.use('/admin', adminRouter(container));

app.use('/api/v1', v1);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/debug/test-email', async (_req, res) => {
  const to = _req.query.to as string;
  if (!to) return res.status(400).json({ error: 'Pass ?to=email@example.com' });
  const port = _req.query.port ? Number(_req.query.port) : undefined;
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

app.use(errorHandler);

const PORT = container.env.PORT;
app.listen(PORT, () => {
  console.log(`PaySplit API running on port ${PORT}`);
  new JobsRunner(container).start();
});

export default app;
