import { KycStatus, Role } from '@prisma/client';

export type AuthUser = {
  id: string;
  email: string;
  role: Role;
  emailVerified: boolean;
  kycStatus: KycStatus;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
