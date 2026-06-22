import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../lib/jwt';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';
import { Role } from '../config/constants';

/**
 * Reads a JWT from the session (web) or the Authorization header (API) and,
 * if valid, attaches the user to req.user and res.locals.currentUser.
 * Never blocks the request — use `requireAuth`/`requireRole` to enforce.
 */
export function attachUser(req: Request, res: Response, next: NextFunction): void {
  const headerToken = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : undefined;
  const token = req.session?.token || headerToken;

  if (token) {
    try {
      const payload = verifyToken(token);
      req.user = { id: payload.sub, email: payload.email, role: payload.role };
      res.locals.currentUser = req.user;
    } catch {
      // Invalid/expired token: clear it silently
      if (req.session) req.session.token = undefined;
      res.locals.currentUser = null;
    }
  } else {
    res.locals.currentUser = null;
  }
  next();
}

/** Determine whether the request expects a JSON response. */
function wantsJson(req: Request): boolean {
  return req.path.startsWith('/api') || req.xhr || req.accepts(['html', 'json']) === 'json';
}

/** Require any authenticated user. */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    if (wantsJson(req)) {
      next(new UnauthorizedError());
      return;
    }
    const redirect = encodeURIComponent(req.originalUrl);
    res.redirect(`/login?redirect=${redirect}`);
    return;
  }
  next();
}

/** Require one of the given roles. */
export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      if (wantsJson(req)) return next(new UnauthorizedError());
      return res.redirect(`/login?redirect=${encodeURIComponent(req.originalUrl)}`);
    }
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError());
    }
    next();
  };
}

/** Convenience guard for admin-only routes. */
export const requireAdmin = requireRole('ADMIN');
