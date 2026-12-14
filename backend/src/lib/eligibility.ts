import { ForbiddenError } from './errors';
import { AuthUser } from '../types/auth';

export function assertKycApproved(user: Pick<AuthUser, 'kycStatus'>) {
  if (user.kycStatus !== 'APPROVED') {
    throw new ForbiddenError('Complete identity verification before doing this.');
  }
}
