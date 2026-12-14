import { Router, raw } from 'express';
import { Container } from '../container';
import { HePaidProvider } from '../providers/hepaid.provider';

export function webhooksRouter(c: Container): Router {
  const r = Router();

  // HePaid webhook needs raw body for signature verification
  r.post('/hepaid', raw({ type: 'application/json' }), async (req, res, next) => {
    try {
      const signature = req.get('hepaid-signature');
      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));

      if (!HePaidProvider.verifyWebhookSignature(signature, rawBody, c.env.HEPAID_WEBHOOK_SECRET)) {
        res.status(401).json({ error: 'Invalid webhook signature' });
        return;
      }

      const body = Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString('utf8')) : req.body;
      const result = await c.webhooks.receive(body);
      res.json(result);
    } catch (e) { next(e); }
  });

  return r;
}
