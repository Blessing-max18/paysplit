import { Router } from 'express';
import { Container } from '../container';
import { authenticate, requireEmailVerified } from '../middleware/auth.middleware';

export function transactionsRouter(c: Container): Router {
  const r = Router();

  r.use(authenticate(c.env), requireEmailVerified);

  r.get('/salary-payments', async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const take = req.query.take ? Math.min(Number(req.query.take), 50) : 20;
      const cursor = req.query.cursor as string | undefined;
      const payments = await c.prisma.salaryPayment.findMany({
        where: { userId },
        orderBy: { receivedAt: 'desc' },
        take,
        ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      });
      res.json(payments);
    } catch (e) { next(e); }
  });

  r.get('/transfers', async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const take = req.query.take ? Math.min(Number(req.query.take), 50) : 20;
      const cursor = req.query.cursor as string | undefined;
      const transfers = await c.prisma.transfer.findMany({
        where: { userId },
        include: { beneficiary: { select: { name: true, bankName: true, accountNumberLast4: true } } },
        orderBy: { createdAt: 'desc' },
        take,
        ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      });
      res.json(transfers);
    } catch (e) { next(e); }
  });

  r.get('/ledger', async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const take = req.query.take ? Math.min(Number(req.query.take), 50) : 20;
      const cursor = req.query.cursor as string | undefined;
      const entries = await c.prisma.ledgerEntry.findMany({
        where: { transaction: { userId } },
        include: { account: { select: { code: true, name: true } }, transaction: { select: { description: true, createdAt: true } } },
        orderBy: { createdAt: 'desc' },
        take,
        ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      });
      res.json(entries);
    } catch (e) { next(e); }
  });

  return r;
}
