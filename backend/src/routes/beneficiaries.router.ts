import { Router } from 'express';
import { z } from 'zod';
import { Container } from '../container';
import { authenticate, requireEmailVerified, requireKyc } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate';

// Must stay in step with the BeneficiaryCategory enum in prisma/schema.prisma.
// SAVINGS/INVESTMENT/CHARITY are not valid there and would fail at the database.
const beneficiaryCategories = [
  'FAMILY',
  'PERSONAL',
  'RENT',
  'UTILITIES',
  'EDUCATION',
  'BILLS',
  'OTHER',
] as const;

const createSchema = z.object({
  name: z.string().min(1).max(100),
  category: z.enum(beneficiaryCategories),
  bankCode: z.string().min(1),
  accountNumber: z.string().length(10),
  narration: z.string().max(100).optional(),
});

const updateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  category: z.enum(beneficiaryCategories).optional(),
  narration: z.string().max(100).optional(),
  bankCode: z.string().min(1).optional(),
  accountNumber: z.string().length(10).optional(),
});

export function beneficiariesRouter(c: Container): Router {
  const r = Router();

  r.use(authenticate(c.env), requireEmailVerified, requireKyc);

  r.get('/banks', async (_req, res, next) => {
    try {
      res.json(await c.beneficiaries.listBanks());
    } catch (e) { next(e); }
  });

  r.post('/resolve', validateBody(z.object({ bankCode: z.string(), accountNumber: z.string().length(10) })), async (req, res, next) => {
    try {
      res.json(await c.beneficiaries.resolve(req.body.bankCode, req.body.accountNumber));
    } catch (e) { next(e); }
  });

  r.post('/', validateBody(createSchema), async (req, res, next) => {
    try {
      res.status(201).json(await c.beneficiaries.create(req.user!.id, req.body));
    } catch (e) { next(e); }
  });

  r.get('/', async (req, res, next) => {
    try {
      res.json(await c.beneficiaries.list(req.user!.id));
    } catch (e) { next(e); }
  });

  r.get('/:id', async (req, res, next) => {
    try {
      res.json(await c.beneficiaries.detail(req.user!.id, req.params.id));
    } catch (e) { next(e); }
  });

  r.patch('/:id', validateBody(updateSchema), async (req, res, next) => {
    try {
      res.json(await c.beneficiaries.update(req.user!.id, req.params.id, req.body));
    } catch (e) { next(e); }
  });

  r.delete('/:id', async (req, res, next) => {
    try {
      await c.beneficiaries.remove(req.user!.id, req.params.id);
      res.status(204).end();
    } catch (e) { next(e); }
  });

  return r;
}
