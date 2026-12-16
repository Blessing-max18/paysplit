import { Router } from 'express';
import { Container } from '../container';
import { authenticate, requireEmailVerified } from '../middleware/auth.middleware';

export function transactionsRouter(c: Container): Router {
  const r = Router();

  r.use(authenticate(c.env), requireEmailVerified);

  r.get('/', async (req, res, next) => {
    try {
      res.json(await c.transactions.list(req.user!.id, {
        page: req.query.page ? Number(req.query.page) : undefined,
        take: req.query.take ? Number(req.query.take) : undefined,
        q: req.query.q as string | undefined,
      }));
    } catch (e) { next(e); }
  });

  r.get('/statements', async (req, res, next) => {
    try {
      const csv = await c.transactions.statementCsv(req.user!.id);
      const stamp = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="paysplit-statement-${stamp}.csv"`);
      res.send(csv);
    } catch (e) { next(e); }
  });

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
