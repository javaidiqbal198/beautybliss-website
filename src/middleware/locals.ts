import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { formatMoney } from '../utils/helpers';
import { CURRENCY_SYMBOL } from '../config/constants';

/**
 * Populates view-layer locals shared by every rendered page: app metadata,
 * the current path, helper functions, and flash messages.
 */
export function viewLocals(req: Request, res: Response, next: NextFunction): void {
  res.locals.appName = env.appName;
  res.locals.appUrl = env.appUrl;
  res.locals.currentPath = req.path;
  res.locals.currentUrl = req.originalUrl;
  res.locals.query = req.query;
  res.locals.formatMoney = formatMoney;
  res.locals.currencySymbol = CURRENCY_SYMBOL;
  res.locals.year = new Date().getFullYear();
  res.locals.stripePublishableKey = env.payment.stripePublishableKey;

  // Pull and clear flash messages
  const flash = req.session?.flash ?? [];
  res.locals.flash = flash;
  if (req.session) req.session.flash = [];

  // Default SEO metadata; pages override as needed
  res.locals.metaTitle = env.appName;
  res.locals.metaDescription =
    'BeautyBliss — premium skincare, makeup and beauty essentials delivered to your door.';
  res.locals.canonical = `${env.appUrl}${req.path}`;

  next();
}

/** Adds a flash message helper to the request. */
export function flashMiddleware(req: Request, _res: Response, next: NextFunction): void {
  (req as Request & { flash: (type: string, message: string) => void }).flash = (
    type: string,
    message: string
  ) => {
    if (!req.session) return;
    if (!req.session.flash) req.session.flash = [];
    req.session.flash.push({ type, message });
  };
  next();
}

/** Computes the current user's cart item count for the header badge. */
export async function cartCount(req: Request, res: Response, next: NextFunction): Promise<void> {
  res.locals.cartCount = 0;
  try {
    if (req.user) {
      const cart = await prisma.cart.findUnique({
        where: { userId: req.user.id },
        include: { items: true },
      });
      res.locals.cartCount = cart?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0;
    }
  } catch {
    // non-fatal
  }
  next();
}
