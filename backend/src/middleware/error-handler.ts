import { Request, Response, NextFunction } from 'express';
import { AppError } from '../lib/errors';
import pino from 'pino';

const logger = pino({ name: 'error-handler' });

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    const body: Record<string, unknown> = { message: err.message };
    if (err.code) body.code = err.code;
    res.status(err.statusCode).json(body);
    return;
  }

  logger.error({ err: err.message, stack: err.stack }, 'Unhandled error');
  res.status(500).json({ message: 'Internal server error' });
}
