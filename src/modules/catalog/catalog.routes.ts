import { Router } from 'express';
import { catalogController } from './catalog.controller';

// Storefront (web) catalog routes
const router = Router();
router.get('/', catalogController.home);
router.get('/products', catalogController.listProducts);
router.get('/categories', catalogController.listCategories);
router.get('/products/:slug', catalogController.productDetail);
export default router;

// API catalog routes
export const catalogApiRouter = Router();
catalogApiRouter.get('/products', catalogController.apiListProducts);
catalogApiRouter.get('/products/:slug', catalogController.apiProductDetail);
catalogApiRouter.get('/categories', catalogController.apiListCategories);
