import { Router } from 'express';
import { wishlistController } from './wishlist.controller';
import { requireAuth } from '../../middleware/auth';

const router = Router();
router.use(requireAuth);
router.get('/', wishlistController.view);
router.post('/add', wishlistController.add);
router.post('/:productId/remove', wishlistController.remove);
export default router;

export const wishlistApiRouter = Router();
wishlistApiRouter.use(requireAuth);
wishlistApiRouter.get('/', wishlistController.apiList);
wishlistApiRouter.post('/', wishlistController.apiAdd);
wishlistApiRouter.delete('/:productId', wishlistController.apiRemove);
