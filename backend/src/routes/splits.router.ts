import { Router } from 'express';
import { Container } from '../container';
import { authenticate, requireEmailVerified, requireKyc } from '../middleware/auth.middleware';
import { requireIdempotencyKey } from '../lib/idempotency';

export function splitsRouter(c: Container): Router {
  const r = Router();

  r.use(authenticate(c.env), requireEmailVerified, requireKyc);

  r.get('/preview', async (req, res, next) => {
    try {
      res.json(await c.executions.preview(req.user!.id));
    } catch (e) { next(e); }
  });

  r.post('/run', async (req, res, next) => {
    try {
      const key = requireIdempotencyKey(req.get('idempotency-key'));
      res.status(201).json(await c.executions.runManual(req.user!.id, key));
    } catch (e) { next(e); }
  });

  r.get('/', async (req, res, next) => {
    try {
      const take = req.query.take ? Number(req.query.take) : 20;
      const cursor = req.query.cursor as string | undefined;
      res.json(await c.executions.list(req.user!.id, take, cursor));
    } catch (e) { next(e); }
  });

  r.get('/:id', async (req, res, next) => {
    try {
      res.json(await c.executions.detail(req.user!.id, req.params.id));
    } catch (e) { next(e); }
  });

  return r;
}
