import { Router } from 'express';
import { Container } from '../container';

export function webhooksRouter(c: Container): Router {
  const r = Router();

  r.post('/flutterwave', async (req, res, next) => {
    try {
      if (!c.paymentProvider.isValidWebhook(req.headers)) {
        res.status(401).json({ error: 'Invalid webhook signature' });
        return;
      }
      const result = await c.webhooks.receive(req.body);
      res.json(result);
    } catch (e) { next(e); }
  });

  return r;
}
