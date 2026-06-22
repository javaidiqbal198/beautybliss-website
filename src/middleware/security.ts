import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import { env } from '../config/env';
import { ForbiddenError } from '../utils/errors';

/** General-purpose rate limiter applied to all traffic. */
export const globalLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
});

/** Stricter limiter for authentication endpoints (brute-force protection). */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  message: 'Too many attempts. Please try again later.',
});

/**
 * Lightweight, dependency-free CSRF protection using the double-submit /
 * synchroniser-token pattern backed by the session. The token is exposed to
 * templates via res.locals.csrfToken.
 */
export function csrfProtection(req: Request, res: Response, next: NextFunction): void {
  if (req.session && !req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(24).toString('hex');
  }
  res.locals.csrfToken = req.session?.csrfToken ?? '';

  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) return next();

  // API clients authenticating via Bearer token are exempt (no ambient cookies)
  if (req.headers.authorization?.startsWith('Bearer ')) return next();

  const submitted =
    (req.body && (req.body._csrf || req.body.csrfToken)) ||
    req.headers['x-csrf-token'] ||
    req.headers['x-xsrf-token'];

  if (!submitted || submitted !== req.session?.csrfToken) {
    return next(new ForbiddenError('Invalid or missing CSRF token. Please refresh and try again.'));
  }
  next();
}
