import { Router } from 'express';
import { z } from 'zod';
import { Container } from '../container';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate';
import { requireIdempotencyKey } from '../lib/idempotency';

const createPayInSchema = z.object({
  userId: z.string().uuid(),
  amountKobo: z.number().int().min(100),
});

const grantAdminSchema = z.object({ email: z.string().email() });

export function adminRouter(c: Container): Router {
  const r = Router();

  r.use(authenticate(c.env), requireAdmin);

  r.get('/stats', async (_req, res, next) => {
    try {
      res.json(await c.admin.stats());
    } catch (e) { next(e); }
  });

  r.get('/admins', async (_req, res, next) => {
    try {
      res.json(await c.admin.admins());
    } catch (e) { next(e); }
  });

  r.post('/admins', validateBody(grantAdminSchema), async (req, res, next) => {
    try {
      res.status(201).json(await c.admin.grantAdmin(req.user!.id, req.body.email, req.ip));
    } catch (e) { next(e); }
  });

  r.delete('/admins/:id', async (req, res, next) => {
    try {
      res.json(await c.admin.revokeAdmin(req.user!.id, req.params.id, req.ip));
    } catch (e) { next(e); }
  });

  r.get('/users', async (req, res, next) => {
    try {
      const q = req.query.q as string | undefined;
      const cursor = req.query.cursor as string | undefined;
      res.json(await c.admin.users({ q, cursor }));
    } catch (e) { next(e); }
  });

  r.get('/users/:id', async (req, res, next) => {
    try {
      res.json(await c.admin.user(req.params.id));
    } catch (e) { next(e); }
  });

  r.get('/salary-payments', async (req, res, next) => {
    try {
      const { userId, isTest, from, to, cursor } = req.query as Record<string, string>;
      res.json(await c.admin.salaryPayments({
        userId, isTest: isTest === 'true' ? true : isTest === 'false' ? false : undefined,
        from, to, cursor,
      }));
    } catch (e) { next(e); }
  });

  r.get('/salary-payments/:id', async (req, res, next) => {
    try {
      res.json(await c.admin.salaryPayment(req.params.id));
    } catch (e) { next(e); }
  });

  r.post('/pay-ins', validateBody(createPayInSchema), async (req, res, next) => {
    try {
      const key = requireIdempotencyKey(req.get('idempotency-key'));
      res.status(201).json(await c.admin.createPayIn(req.user!.id, req.body.userId, req.body.amountKobo, key, req.ip));
    } catch (e) { next(e); }
  });

  r.get('/pay-ins', async (req, res, next) => {
    try {
      res.json(await c.admin.payIns(req.query.cursor as string | undefined));
    } catch (e) { next(e); }
  });

  r.get('/pay-ins/:id', async (req, res, next) => {
    try {
      res.json(await c.admin.payIn(req.params.id));
    } catch (e) { next(e); }
  });

  return r;
}
