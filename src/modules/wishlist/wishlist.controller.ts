import { Request, Response } from 'express';
import { wishlistService } from './wishlist.service';
import { asyncHandler } from '../../utils/asyncHandler';
import { analyticsService } from '../analytics/analytics.service';
import { ANALYTICS_EVENTS } from '../../config/constants';

export const wishlistController = {
  view: asyncHandler(async (req: Request, res: Response) => {
    const items = await wishlistService.list(req.user!.id);
    res.render('storefront/wishlist', {
      title: 'Your wishlist',
      items,
      layout: 'layouts/main',
    });
  }),

  add: asyncHandler(async (req: Request, res: Response) => {
    await wishlistService.add(req.user!.id, req.body.productId);
    await analyticsService.track(ANALYTICS_EVENTS.ADD_TO_WISHLIST, req.user!.id, {
      productId: req.body.productId,
    });
    req.flash?.('success', 'Saved to your wishlist');
    res.redirect(req.body.redirect || '/wishlist');
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await wishlistService.remove(req.user!.id, req.params.productId);
    req.flash?.('info', 'Removed from your wishlist');
    res.redirect(req.body.redirect || '/wishlist');
  }),

  // ---- API ----
  apiList: asyncHandler(async (req: Request, res: Response) => {
    res.json({ success: true, data: await wishlistService.list(req.user!.id) });
  }),
  apiAdd: asyncHandler(async (req: Request, res: Response) => {
    await wishlistService.add(req.user!.id, req.body.productId);
    res.status(201).json({ success: true });
  }),
  apiRemove: asyncHandler(async (req: Request, res: Response) => {
    await wishlistService.remove(req.user!.id, req.params.productId);
    res.json({ success: true });
  }),
};
