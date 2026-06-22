import { Request, Response } from 'express';
import { authService } from './auth.service';
import { asyncHandler } from '../../utils/asyncHandler';
import { ANALYTICS_EVENTS } from '../../config/constants';
import { analyticsService } from '../analytics/analytics.service';

function safeRedirect(target: unknown): string {
  // Only allow internal redirects (prevent open-redirect attacks)
  if (typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')) {
    return target;
  }
  return '/';
}

export const authController = {
  // ---- Web (rendered) ----
  showRegister: (req: Request, res: Response) => {
    res.render('storefront/auth/register', {
      title: 'Create an account',
      values: {},
      errors: {},
      layout: 'layouts/main',
    });
  },

  register: asyncHandler(async (req: Request, res: Response) => {
    const { user, token } = await authService.register(req.body);
    req.session.token = token;
    await analyticsService.track(ANALYTICS_EVENTS.SIGNUP, user.id);
    req.flash?.('success', `Welcome, ${user.firstName}! Your account has been created.`);
    res.redirect(safeRedirect(req.body.redirect) || '/account');
  }),

  showLogin: (req: Request, res: Response) => {
    res.render('storefront/auth/login', {
      title: 'Sign in',
      values: { redirect: req.query.redirect },
      errors: {},
      layout: 'layouts/main',
    });
  },

  login: asyncHandler(async (req: Request, res: Response) => {
    const { user, token } = await authService.login(req.body.email, req.body.password);
    req.session.token = token;
    await analyticsService.track(ANALYTICS_EVENTS.LOGIN, user.id);
    req.flash?.('success', `Welcome back, ${user.firstName}!`);
    const dest = user.role === 'ADMIN' ? '/admin' : safeRedirect(req.body.redirect);
    res.redirect(dest);
  }),

  logout: (req: Request, res: Response) => {
    req.session.destroy(() => {
      res.redirect('/');
    });
  },

  // ---- API (JSON) ----
  apiRegister: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body);
    await analyticsService.track(ANALYTICS_EVENTS.SIGNUP, result.user.id);
    res.status(201).json({ success: true, data: result });
  }),

  apiLogin: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body.email, req.body.password);
    await analyticsService.track(ANALYTICS_EVENTS.LOGIN, result.user.id);
    res.json({ success: true, data: result });
  }),
};
