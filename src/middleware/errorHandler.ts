import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { AppError, NotFoundError } from '../utils/errors';
import { logger } from '../lib/logger';
import { env } from '../config/env';

/** 404 handler — reached when no route matched. */
export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
}

/** Normalise known Prisma errors into AppErrors. */
function normalise(err: unknown): AppError {
  if (err instanceof AppError) return err;

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return new AppError('A record with these details already exists', 409, 'CONFLICT');
    }
    if (err.code === 'P2025') {
      return new AppError('The requested record was not found', 404, 'NOT_FOUND');
    }
  }
  if (err instanceof Prisma.PrismaClientValidationError) {
    return new AppError('Invalid data supplied', 400, 'BAD_REQUEST');
  }

  const message = err instanceof Error ? err.message : 'Unexpected error';
  const wrapped = new AppError(message, 500, 'INTERNAL_ERROR');
  (wrapped as { isOperational: boolean }).isOperational = false;
  return wrapped;
}

function wantsJson(req: Request): boolean {
  return req.path.startsWith('/api') || req.xhr || req.accepts(['html', 'json']) === 'json';
}

/** Central error handler for both API (JSON) and web (rendered) responses. */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const appError = normalise(err);

  const logPayload = {
    statusCode: appError.statusCode,
    code: appError.code,
    path: req.originalUrl,
    method: req.method,
    userId: req.user?.id,
  };
  if (appError.statusCode >= 500 || !appError.isOperational) {
    logger.error(appError.message, { ...logPayload, stack: appError.stack });
  } else {
    logger.warn(appError.message, logPayload);
  }

  if (res.headersSent) return;

  if (wantsJson(req)) {
    res.status(appError.statusCode).json({
      success: false,
      error: {
        code: appError.code,
        message: appError.message,
        details: appError.details,
      },
    });
    return;
  }

  res.status(appError.statusCode).render('error', {
    title: `Error ${appError.statusCode}`,
    statusCode: appError.statusCode,
    message: appError.isOperational ? appError.message : 'Something went wrong on our end.',
    showStack: !env.isProd && !appError.isOperational,
    stack: appError.stack,
    layout: 'layouts/main',
  });
}
