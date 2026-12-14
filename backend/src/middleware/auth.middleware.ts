import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { getPrisma } from '../lib/prisma';
import { Env } from '../config/env';
import { AuthUser } from '../types/auth';

export function authenticate(env: Env) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      res.status(401).json({ message: 'Missing access token' });
      return;
    }

    try {
      const payload = jwt.verify(header.slice(7), env.JWT_ACCESS_SECRET) as {
        sub: string;
        role: string;
      };

      const user = await getPrisma().user.findUnique({
        where: { id: payload.sub },
      });
      if (!user) {
        res.status(401).json({ message: 'Invalid access token' });
        return;
      }

      const authUser: AuthUser = {
        id: user.id,
        email: user.email,
        role: user.role,
        emailVerified: !!user.emailVerifiedAt,
        kycStatus: user.kycStatus,
      };
      req.user = authUser;
      next();
    } catch {
      res.status(401).json({ message: 'Invalid or expired access token' });
    }
  };
}

export function requireEmailVerified(req: Request, res: Response, next: NextFunction) {
  if (!req.user?.emailVerified) {
    res.status(403).json({ code: 'EMAIL_NOT_VERIFIED', message: 'Verify your email first' });
    return;
  }
  next();
}

export function requireKyc(req: Request, res: Response, next: NextFunction) {
  if (req.user?.kycStatus !== 'APPROVED') {
    res.status(403).json({ code: 'KYC_REQUIRED', message: 'Complete identity verification before doing this.' });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== 'ADMIN') {
    res.status(403).json({ message: 'Not allowed' });
    return;
  }
  next();
}
