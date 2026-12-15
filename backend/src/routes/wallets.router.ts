import { Router } from 'express';
import { z } from 'zod';
import { Container } from '../container';
import { authenticate, requireEmailVerified, requireKyc } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate';
import { requireIdempotencyKey } from '../lib/idempotency';

// Must stay in step with the WalletCategory enum in prisma/schema.prisma.
const walletCategories = [
  'SAVINGS',
  'EMERGENCY',
  'RENT',
  'BILLS',
  'EDUCATION',
  'TRAVEL',
  'INVESTMENT',
  'OTHER',
] as const;

const createSchema = z.object({
  name: z.string().min(1).max(100),
  category: z.enum(walletCategories),
  targetKobo: z.number().int().min(0).optional(),
});

const updateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  category: z.enum(walletCategories).optional(),
  targetKobo: z.number().int().min(0).optional(),
});

const moveSchema = z.object({
  amountKobo: z.number().int().min(1),
});

export function walletsRouter(c: Container): Router {
  const r = Router();

  r.use(authenticate(c.env), requireEmailVerified, requireKyc);

  r.post('/', validateBody(createSchema), async (req, res, next) => {
    try {
      res.status(201).json(await c.wallets.create(req.user!.id, req.body));
    } catch (e) { next(e); }
  });

  r.get('/', async (req, res, next) => {
    try {
      res.json(await c.wallets.list(req.user!.id));
    } catch (e) { next(e); }
  });

  r.get('/:id', async (req, res, next) => {
    try {
      res.json(await c.wallets.detail(req.user!.id, req.params.id));
    } catch (e) { next(e); }
  });

  r.patch('/:id', validateBody(updateSchema), async (req, res, next) => {
    try {
      res.json(await c.wallets.update(req.user!.id, req.params.id, req.body));
    } catch (e) { next(e); }
  });

  r.delete('/:id', async (req, res, next) => {
    try {
      await c.wallets.remove(req.user!.id, req.params.id);
      res.status(204).end();
    } catch (e) { next(e); }
  });

  r.post('/:id/move-to-salary', validateBody(moveSchema), async (req, res, next) => {
    try {
      const key = requireIdempotencyKey(req.get('idempotency-key'));
      res.json(await c.wallets.moveToSalary(req.user!, req.params.id, req.body.amountKobo, key));
    } catch (e) { next(e); }
  });

  return r;
}
