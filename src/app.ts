import path from 'path';
import express, { Application, Request, Response } from 'express';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import helmet from 'helmet';
import morgan from 'morgan';
import expressLayouts from 'express-ejs-layouts';

import { env } from './config/env';
import { logger } from './lib/logger';
import { attachUser } from './middleware/auth';
import { viewLocals, flashMiddleware, cartCount } from './middleware/locals';
import { globalLimiter, csrfProtection } from './middleware/security';
import { notFoundHandler, errorHandler } from './middleware/errorHandler';

// Route modules
import api from './api';
import authRoutes from './modules/auth/auth.routes';
import catalogRoutes from './modules/catalog/catalog.routes';
import cartRoutes from './modules/cart/cart.routes';
import wishlistRoutes from './modules/wishlist/wishlist.routes';
import reviewRoutes from './modules/review/review.routes';
import orderRoutes from './modules/order/order.routes';
import accountRoutes from './modules/account/account.routes';
import adminRoutes from './modules/admin/admin.routes';

export function createApp(): Application {
  const app = express();

  app.set('trust proxy', 1);

  // ── View engine ──
  app.set('view engine', 'ejs');
  app.set('views', path.join(process.cwd(), 'views'));
  app.use(expressLayouts);
  app.set('layout', 'layouts/main');

  // ── Security headers (CSP relaxed enough for inline structured data & CDN styles) ──
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  // ── Core middleware ──
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  if (!env.isTest) {
    app.use(
      morgan('combined', {
        stream: { write: (msg) => logger.http?.(msg.trim()) ?? logger.info(msg.trim()) },
      })
    );
  }

  // ── Sessions ──
  app.use(
    session({
      name: 'bb.sid',
      secret: env.sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: env.isProd,
        maxAge: 1000 * 60 * 60 * 24 * 7,
      },
    })
  );

  // ── Static assets ──
  app.use(
    '/static',
    express.static(path.join(process.cwd(), 'public'), { maxAge: env.isProd ? '7d' : 0 })
  );
  app.use('/robots.txt', (_req, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${env.appUrl}/sitemap.xml\n`);
  });

  // ── Rate limiting & context ──
  app.use(globalLimiter);
  app.use(attachUser);
  app.use(flashMiddleware);
  app.use(viewLocals);
  app.use(cartCount);

  // ── JSON API (CSRF-exempt via Bearer tokens) ──
  app.use('/api', api);

  // ── CSRF protection for state-changing web forms ──
  app.use(csrfProtection);

  // ── Web routes ──
  app.use('/', authRoutes);
  app.use('/', catalogRoutes);
  app.use('/cart', cartRoutes);
  app.use('/wishlist', wishlistRoutes);
  app.use('/reviews', reviewRoutes);
  app.use('/checkout', orderRoutes);
  app.use('/account', accountRoutes);
  app.use('/admin', adminRoutes);

  // Static informational pages
  app.get('/about', (_req: Request, res: Response) =>
    res.render('storefront/static/about', { title: 'About BeautyBliss', layout: 'layouts/main' })
  );
  app.get('/contact', (_req: Request, res: Response) =>
    res.render('storefront/static/contact', { title: 'Contact us', layout: 'layouts/main' })
  );

  // ── Error handling ──
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
