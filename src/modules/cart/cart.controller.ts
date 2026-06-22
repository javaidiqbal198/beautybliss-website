import { Request, Response } from 'express';
import { cartService } from './cart.service';
import { asyncHandler } from '../../utils/asyncHandler';
import { analyticsService } from '../analytics/analytics.service';
import { ANALYTICS_EVENTS } from '../../config/constants';

function getAppliedCode(req: Request): string | undefined {
  const code = (req.session as unknown as { discountCode?: string }).discountCode;
  return code;
}

export const cartController = {
  view: asyncHandler(async (req: Request, res: Response) => {
    const cart = await cartService.getOrCreateCart(req.user!.id);
    const totals = await cartService.computeTotals(cart.items, getAppliedCode(req));
    res.render('storefront/cart', {
      title: 'Your basket',
      cart,
      totals,
      appliedCode: getAppliedCode(req),
      layout: 'layouts/main',
    });
  }),

  add: asyncHandler(async (req: Request, res: Response) => {
    const { productId } = req.body;
    const quantity = Number(req.body.quantity) || 1;
    await cartService.addItem(req.user!.id, productId, quantity);
    await analyticsService.track(ANALYTICS_EVENTS.ADD_TO_CART, req.user!.id, { productId });
    req.flash?.('success', 'Added to your basket');
    res.redirect(req.body.redirect || '/cart');
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    await cartService.updateItem(req.user!.id, req.params.itemId, Number(req.body.quantity));
    res.redirect('/cart');
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await cartService.removeItem(req.user!.id, req.params.itemId);
    await analyticsService.track(ANALYTICS_EVENTS.REMOVE_FROM_CART, req.user!.id);
    req.flash?.('info', 'Item removed from your basket');
    res.redirect('/cart');
  }),

  applyDiscount: asyncHandler(async (req: Request, res: Response) => {
    const cart = await cartService.getOrCreateCart(req.user!.id);
    const subtotal = cart.items.reduce((s, i) => s + i.product.price * i.quantity, 0);
    const code = String(req.body.code || '').trim();
    const { discountService } = await import('../discount/discount.service');
    const result = await discountService.evaluate(code, subtotal);
    if (result.valid) {
      (req.session as unknown as { discountCode?: string }).discountCode = code.toUpperCase();
      req.flash?.('success', 'Discount applied!');
    } else {
      (req.session as unknown as { discountCode?: string }).discountCode = undefined;
      req.flash?.('error', result.reason || 'Invalid discount code');
    }
    res.redirect('/cart');
  }),

  removeDiscount: asyncHandler(async (req: Request, res: Response) => {
    (req.session as unknown as { discountCode?: string }).discountCode = undefined;
    res.redirect('/cart');
  }),

  // ---- API ----
  apiGet: asyncHandler(async (req: Request, res: Response) => {
    const cart = await cartService.getOrCreateCart(req.user!.id);
    const totals = await cartService.computeTotals(cart.items, getAppliedCode(req));
    res.json({ success: true, data: { cart, totals } });
  }),

  apiAdd: asyncHandler(async (req: Request, res: Response) => {
    const cart = await cartService.addItem(
      req.user!.id,
      req.body.productId,
      Number(req.body.quantity) || 1
    );
    await analyticsService.track(ANALYTICS_EVENTS.ADD_TO_CART, req.user!.id);
    res.status(201).json({ success: true, data: cart });
  }),

  apiUpdate: asyncHandler(async (req: Request, res: Response) => {
    const cart = await cartService.updateItem(
      req.user!.id,
      req.params.itemId,
      Number(req.body.quantity)
    );
    res.json({ success: true, data: cart });
  }),

  apiRemove: asyncHandler(async (req: Request, res: Response) => {
    const cart = await cartService.removeItem(req.user!.id, req.params.itemId);
    res.json({ success: true, data: cart });
  }),
};
