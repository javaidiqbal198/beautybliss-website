import { Router } from 'express';
import { orderController } from './order.controller';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { checkoutSchema } from './order.validation';

const router = Router();
router.use(requireAuth);
router.get('/', orderController.showCheckout);
router.post('/', validate(checkoutSchema), orderController.placeOrder);
export default router;

export const orderApiRouter = Router();
orderApiRouter.post('/checkout', requireAuth, validate(checkoutSchema), orderController.apiCheckout);
