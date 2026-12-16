import { Router } from 'express';
import { z } from 'zod';
import { Container } from '../container';
import { validateBody } from '../middleware/validate';
import { authenticate, requireEmailVerified } from '../middleware/auth.middleware';

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  confirmPassword: z.string(),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
});

const adminSignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  confirmPassword: z.string(),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  setupKey: z.string().min(1),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({ refreshToken: z.string().min(1) });

const forgotSchema = z.object({ email: z.string().email() });

const resetSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
  confirmPassword: z.string(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

const updateProfileSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  phone: z.string().max(20).optional(),
  country: z.string().max(5).optional(),
  salaryDay: z.number().int().min(1).max(31).optional(),
  emailNotifications: z.object({
    salary: z.boolean().optional(),
    splits: z.boolean().optional(),
    transfers: z.boolean().optional(),
  }).optional(),
});

const verifyCodeSchema = z.object({ code: z.string().length(6) });

const resendSchema = z.object({ email: z.string().email() });

export function authRouter(c: Container): Router {
  const r = Router();

  r.post('/signup', validateBody(signupSchema), async (req, res, next) => {
    try {
      res.status(201).json(await c.auth.signup(req.body, req.ip));
    } catch (e) { next(e); }
  });

  r.post('/admin-signup', validateBody(adminSignupSchema), async (req, res, next) => {
    try {
      res.status(201).json(await c.auth.adminSignup(req.body, req.ip));
    } catch (e) { next(e); }
  });

  r.post('/login', validateBody(loginSchema), async (req, res, next) => {
    try {
      res.json(await c.auth.login(req.body.email, req.body.password, req.ip, req.get('user-agent')));
    } catch (e) { next(e); }
  });

  r.post('/refresh', validateBody(refreshSchema), async (req, res, next) => {
    try {
      res.json(await c.auth.refresh(req.body.refreshToken));
    } catch (e) { next(e); }
  });

  r.post('/logout', validateBody(refreshSchema), async (req, res, next) => {
    try {
      res.json(await c.auth.logout(req.body.refreshToken));
    } catch (e) { next(e); }
  });

  r.get('/verify-email', async (req, res, next) => {
    try {
      const token = req.query.token as string;
      res.json(await c.auth.verifyEmail(token));
    } catch (e) { next(e); }
  });

  r.post('/verify-email', validateBody(verifyCodeSchema), async (req, res, next) => {
    try {
      res.json(await c.auth.verifyEmail(req.body.code));
    } catch (e) { next(e); }
  });

  r.post('/resend-verification', validateBody(resendSchema), async (req, res, next) => {
    try {
      res.json(await c.auth.resendVerification(req.body.email));
    } catch (e) { next(e); }
  });

  r.post('/forgot-password', validateBody(forgotSchema), async (req, res, next) => {
    try {
      res.json(await c.auth.forgotPassword(req.body.email, req.ip));
    } catch (e) { next(e); }
  });

  r.post('/reset-password', validateBody(resetSchema), async (req, res, next) => {
    try {
      res.json(await c.auth.resetPassword(req.body, req.ip));
    } catch (e) { next(e); }
  });

  r.get('/me', authenticate(c.env), async (req, res, next) => {
    try {
      const user = await c.prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
      res.json(c.auth.me(user));
    } catch (e) { next(e); }
  });

  r.patch('/me', authenticate(c.env), requireEmailVerified, validateBody(updateProfileSchema), async (req, res, next) => {
    try {
      res.json(await c.auth.updateProfile(req.user!.id, req.body));
    } catch (e) { next(e); }
  });

  r.post('/change-password', authenticate(c.env), validateBody(changePasswordSchema), async (req, res, next) => {
    try {
      res.json(await c.auth.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword));
    } catch (e) { next(e); }
  });

  return r;
}
