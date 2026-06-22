import { Router } from 'express';
import { accountController } from './account.controller';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { profileSchema, passwordSchema, addressSchema } from './account.validation';

const router = Router();
router.use(requireAuth);

router.get('/', accountController.dashboard);
router.get('/profile', accountController.showProfile);
router.post('/profile', validate(profileSchema), accountController.updateProfile);
router.post('/password', validate(passwordSchema), accountController.changePassword);

router.get('/addresses', accountController.listAddresses);
router.post('/addresses', validate(addressSchema), accountController.addAddress);
router.post('/addresses/:id/delete', accountController.deleteAddress);

router.get('/orders', accountController.listOrders);
router.get('/orders/:orderNumber', accountController.orderDetail);

export default router;

export const accountApiRouter = Router();
accountApiRouter.use(requireAuth);
accountApiRouter.get('/profile', accountController.apiProfile);
accountApiRouter.get('/orders', accountController.apiOrders);
accountApiRouter.get('/orders/:orderNumber', accountController.apiOrderDetail);
