import { Router } from 'express';
import { z } from 'zod';
import { Container } from '../container';
import { authenticate, requireEmailVerified } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate';

const identitySchema = z.object({
  idType: z.enum(['BVN', 'NIN']),
  idNumber: z.string().min(10).max(20),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const selfieSchema = z.object({
  idNumber: z.string().min(10).max(20),
  selfieImage: z.string().min(1),
});

export function kycRouter(c: Container): Router {
  const r = Router();

  r.use(authenticate(c.env), requireEmailVerified);

  r.get('/status', async (req, res, next) => {
    try {
      res.json(await c.kyc.status(req.user!.id));
    } catch (e) { next(e); }
  });

  r.post('/identity', validateBody(identitySchema), async (req, res, next) => {
    try {
      res.json(await c.kyc.submitIdentity(req.user!, req.body.idType, req.body.idNumber, req.ip));
    } catch (e) { next(e); }
  });

  r.post('/selfie', validateBody(selfieSchema), async (req, res, next) => {
    try {
      res.json(await c.kyc.submitSelfie(req.user!, req.body.idNumber, req.body.selfieImage, req.ip));
    } catch (e) { next(e); }
  });

  return r;
}
