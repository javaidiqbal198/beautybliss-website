import { Router } from 'express';
import { cartController } from './cart.controller';
import { requireAuth } from '../../middleware/auth';

const router = Router();
router.use(requireAuth);
router.get('/', cartController.view);
router.post('/add', cartController.add);
router.post('/items/:itemId', cartController.update);
router.post('/items/:itemId/remove', cartController.remove);
router.post('/discount', cartController.applyDiscount);
router.post('/discount/remove', cartController.removeDiscount);
export default router;

export const cartApiRouter = Router();
cartApiRouter.use(requireAuth);
cartApiRouter.get('/', cartController.apiGet);
cartApiRouter.post('/add', cartController.apiAdd);
cartApiRouter.patch('/items/:itemId', cartController.apiUpdate);
cartApiRouter.delete('/items/:itemId', cartController.apiRemove);
