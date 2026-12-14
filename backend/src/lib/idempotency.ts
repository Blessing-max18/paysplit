import { BadRequestError } from './errors';

export function requireIdempotencyKey(key: string | undefined): string {
  if (!key || key.length < 8 || key.length > 100) {
    throw new BadRequestError('Send an Idempotency-Key header (8-100 characters).');
  }
  return key;
}
