import { Router } from 'express';
import { adminController } from './admin.controller';
import { requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  productSchema,
  categorySchema,
  discountSchema,
  promotionSchema,
} from './admin.validation';
import { updateOrderStatusSchema } from '../order/order.validation';

const router = Router();

// Every admin route requires an authenticated ADMIN user
router.use(requireAdmin);

router.get('/', adminController.dashboard);
router.get('/analytics', adminController.analytics);

// Products
router.get('/products', adminController.listProducts);
router.get('/products/new', adminController.newProduct);
router.post('/products', validate(productSchema), adminController.createProduct);
router.get('/products/:id/edit', adminController.editProduct);
router.post('/products/:id', validate(productSchema), adminController.updateProduct);
router.post('/products/:id/delete', adminController.deleteProduct);

// Inventory
router.get('/inventory', adminController.inventory);
router.post('/inventory/:id', adminController.adjustStock);

// Categories
router.get('/categories', adminController.listCategories);
router.post('/categories', validate(categorySchema), adminController.createCategory);
router.post('/categories/:id', validate(categorySchema), adminController.updateCategory);
router.post('/categories/:id/delete', adminController.deleteCategory);

// Orders
router.get('/orders', adminController.listOrders);
router.get('/orders/:id', adminController.orderDetail);
router.post(
  '/orders/:id/status',
  validate(updateOrderStatusSchema),
  adminController.updateOrderStatus
);

// Customers
router.get('/customers', adminController.listCustomers);
router.get('/customers/:id', adminController.customerDetail);
router.post('/customers/:id/toggle', adminController.toggleCustomer);

// Discounts
router.get('/discounts', adminController.listDiscounts);
router.post('/discounts', validate(discountSchema), adminController.createDiscount);
router.post('/discounts/:id/toggle', adminController.toggleDiscount);
router.post('/discounts/:id/delete', adminController.deleteDiscount);

// Promotions
router.get('/promotions', adminController.listPromotions);
router.post('/promotions', validate(promotionSchema), adminController.createPromotion);
router.post('/promotions/:id/delete', adminController.deletePromotion);

// Reviews
router.get('/reviews', adminController.listReviews);
router.post('/reviews/:id/moderate', adminController.moderateReview);
router.post('/reviews/:id/delete', adminController.deleteReview);

export default router;
