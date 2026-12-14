import { Router } from 'express';
import { Container } from '../container';
import { authenticate } from '../middleware/auth.middleware';

export function notificationsRouter(c: Container): Router {
  const r = Router();

  r.use(authenticate(c.env));

  r.get('/', async (req, res, next) => {
    try {
      res.json(await c.notifications.list(req.user!.id));
    } catch (e) { next(e); }
  });

  r.get('/unread-count', async (req, res, next) => {
    try {
      res.json(await c.notifications.unreadCount(req.user!.id));
    } catch (e) { next(e); }
  });

  r.post('/:id/read', async (req, res, next) => {
    try {
      await c.notifications.markRead(req.user!.id, req.params.id);
      res.status(204).end();
    } catch (e) { next(e); }
  });

  r.post('/read-all', async (req, res, next) => {
    try {
      await c.notifications.markAllRead(req.user!.id);
      res.status(204).end();
    } catch (e) { next(e); }
  });

  return r;
}
