import { Router } from 'express';
import { Container } from '../container';
import { authenticate, requireEmailVerified } from '../middleware/auth.middleware';

export function dashboardRouter(c: Container): Router {
  const r = Router();

  r.use(authenticate(c.env), requireEmailVerified);

  r.get('/', async (req, res, next) => {
    try {
      const userId = req.user!.id;

      const [user, account, wallets, beneficiaries, rules, latestSalary, recentExecutions, unread] = await Promise.all([
        c.prisma.user.findUniqueOrThrow({ where: { id: userId } }),
        c.accounts.getWithBalance(userId),
        c.wallets.list(userId),
        c.beneficiaries.list(userId),
        c.rules.list(userId),
        c.prisma.salaryPayment.findFirst({ where: { userId }, orderBy: { receivedAt: 'desc' } }),
        c.executions.list(userId, 5),
        c.notifications.unreadCount(userId),
      ]);

      res.json({
        user: c.auth.me(user),
        salaryAccount: account,
        wallets,
        beneficiaries,
        rules,
        latestSalary,
        recentExecutions,
        unreadNotifications: unread,
      });
    } catch (e) { next(e); }
  });

  return r;
}
