import { Router } from 'express';
import { z } from 'zod';
import { Container } from '../container';
import { authenticate, requireEmailVerified, requireKyc } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate';

const createSchema = z.object({
  name: z.string().min(1).max(100),
  destinationType: z.enum(['WALLET', 'BENEFICIARY']),
  destinationId: z.string().uuid(),
  priority: z.number().int().min(1).max(100),
  method: z.enum(['FIXED', 'PERCENT']),
  amountKobo: z.number().int().min(1).optional(),
  percentage: z.number().min(0.01).max(100).optional(),
});

const updateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  priority: z.number().int().min(1).max(100).optional(),
  method: z.enum(['FIXED', 'PERCENT']).optional(),
  amountKobo: z.number().int().min(1).optional(),
  percentage: z.number().min(0.01).max(100).optional(),
});

export function rulesRouter(c: Container): Router {
  const r = Router();

  r.use(authenticate(c.env), requireEmailVerified, requireKyc);

  r.post('/', validateBody(createSchema), async (req, res, next) => {
    try {
      res.status(201).json(await c.rules.create(req.user!.id, req.body));
    } catch (e) { next(e); }
  });

  r.get('/', async (req, res, next) => {
    try {
      const status = req.query.status as string | undefined;
      res.json(await c.rules.list(req.user!.id, status as any));
    } catch (e) { next(e); }
  });

  r.get('/:id', async (req, res, next) => {
    try {
      res.json(await c.rules.detail(req.user!.id, req.params.id));
    } catch (e) { next(e); }
  });

  r.patch('/:id', validateBody(updateSchema), async (req, res, next) => {
    try {
      res.json(await c.rules.update(req.user!, req.params.id, req.body));
    } catch (e) { next(e); }
  });

  r.post('/:id/activate', async (req, res, next) => {
    try {
      res.json(await c.rules.activate(req.user!, req.params.id));
    } catch (e) { next(e); }
  });

  r.post('/:id/pause', async (req, res, next) => {
    try {
      res.json(await c.rules.pause(req.user!.id, req.params.id));
    } catch (e) { next(e); }
  });

  r.delete('/:id', async (req, res, next) => {
    try {
      await c.rules.remove(req.user!.id, req.params.id);
      res.status(204).end();
    } catch (e) { next(e); }
  });

  return r;
}
