import { Router } from 'express';
import { reviewController } from './review.controller';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { reviewSchema } from './review.validation';

const router = Router();
router.post('/', requireAuth, validate(reviewSchema), reviewController.submit);
export default router;

export const reviewApiRouter = Router();
reviewApiRouter.get('/product/:productId', reviewController.apiList);
reviewApiRouter.post('/', requireAuth, validate(reviewSchema), reviewController.apiSubmit);
