import { Router } from 'express';
import { authApiRouter } from './modules/auth/auth.routes';
import { catalogApiRouter } from './modules/catalog/catalog.routes';
import { cartApiRouter } from './modules/cart/cart.routes';
import { wishlistApiRouter } from './modules/wishlist/wishlist.routes';
import { reviewApiRouter } from './modules/review/review.routes';
import { orderApiRouter } from './modules/order/order.routes';
import { accountApiRouter } from './modules/account/account.routes';

/**
 * Versioned JSON API. Mirrors the storefront functionality for programmatic
 * clients (mobile apps, integrations) and is the surface exercised by the
 * integration test-suite.
 */
const api = Router();

api.get('/health', (_req, res) => {
  res.json({ success: true, status: 'ok', time: new Date().toISOString() });
});

api.use('/auth', authApiRouter);
api.use('/catalog', catalogApiRouter);
api.use('/cart', cartApiRouter);
api.use('/wishlist', wishlistApiRouter);
api.use('/reviews', reviewApiRouter);
api.use('/orders', orderApiRouter);
api.use('/account', accountApiRouter);

export default api;
