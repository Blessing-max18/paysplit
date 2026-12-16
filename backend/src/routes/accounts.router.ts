import { Router } from 'express';
import { Container } from '../container';
import { authenticate, requireEmailVerified, requireKyc } from '../middleware/auth.middleware';

export function accountsRouter(c: Container): Router {
  const r = Router();

  r.use(authenticate(c.env), requireEmailVerified);

  r.get('/', async (req, res, next) => {
    try {
      res.json(await c.accounts.getWithBalance(req.user!.id));
    } catch (e) { next(e); }
  });

  r.post('/', requireKyc, async (req, res, next) => {
    try {
      res.status(201).json(await c.accounts.provision(req.user!.id));
    } catch (e) { next(e); }
  });

  return r;
}
