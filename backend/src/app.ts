import './lib/bigint-json';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Container } from './container';
import { errorHandler } from './middleware/error-handler';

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

/**
 * Builds the HTTP app around an already-created container, without binding a
 * port, so tests can drive it in-process with supertest.
 */
export function createApp(container: Container) {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({
    origin: (origin, cb) => cb(null, true),
    credentials: true,
  }));
  app.use(express.json({ limit: '2mb' }));

  // Rate limits are per-process and would make a test run fail on its own
  // repeated logins rather than on anything being wrong.
  if (container.env.NODE_ENV !== 'test') {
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
  }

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

  app.use(errorHandler);

  return app;
}
