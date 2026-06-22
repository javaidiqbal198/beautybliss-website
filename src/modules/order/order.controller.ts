import { Request, Response } from 'express';
import { orderService } from './order.service';
import { cartService } from '../cart/cart.service';
import { asyncHandler } from '../../utils/asyncHandler';
import { analyticsService } from '../analytics/analytics.service';
import { ANALYTICS_EVENTS } from '../../config/constants';

function sessionDiscount(req: Request): string | undefined {
  return (req.session as unknown as { discountCode?: string }).discountCode;
}

export const orderController = {
  // ---- Checkout page ----
  showCheckout: asyncHandler(async (req: Request, res: Response) => {
    const cart = await cartService.getOrCreateCart(req.user!.id);
    if (cart.items.length === 0) {
      req.flash?.('info', 'Your basket is empty');
      return res.redirect('/cart');
    }
    const totals = await cartService.computeTotals(cart.items, sessionDiscount(req));
    await analyticsService.track(ANALYTICS_EVENTS.CHECKOUT_START, req.user!.id);
    res.render('storefront/checkout', {
      title: 'Checkout',
      cart,
      totals,
      appliedCode: sessionDiscount(req),
      values: {},
      errors: {},
      layout: 'layouts/main',
    });
  }),

  // ---- Place order ----
  placeOrder: asyncHandler(async (req: Request, res: Response) => {
    const b = req.body;
    const order = await orderService.checkout(req.user!.id, {
      shipping: {
        fullName: b.fullName,
        line1: b.line1,
        line2: b.line2,
        city: b.city,
        state: b.state,
        postalCode: b.postalCode,
        country: b.country,
        phone: b.phone,
      },
      discountCode: sessionDiscount(req) || b.discountCode || undefined,
      saveAddress: Boolean(b.saveAddress),
      card: {
        number: b.cardNumber,
        name: b.cardName,
        expiry: b.cardExpiry,
        cvc: b.cardCvc,
      },
    });
    // Clear applied discount from the session
    (req.session as unknown as { discountCode?: string }).discountCode = undefined;
    res.redirect(`/account/orders/${order.orderNumber}?placed=1`);
  }),

  // ---- API checkout ----
  apiCheckout: asyncHandler(async (req: Request, res: Response) => {
    const b = req.body;
    const order = await orderService.checkout(req.user!.id, {
      shipping: {
        fullName: b.fullName,
        line1: b.line1,
        line2: b.line2,
        city: b.city,
        state: b.state,
        postalCode: b.postalCode,
        country: b.country,
        phone: b.phone,
      },
      discountCode: b.discountCode || undefined,
      saveAddress: Boolean(b.saveAddress),
      card: { number: b.cardNumber, name: b.cardName, expiry: b.cardExpiry, cvc: b.cardCvc },
    });
    res.status(201).json({ success: true, data: order });
  }),
};
