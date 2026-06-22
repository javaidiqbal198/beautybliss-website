import { Request, Response } from 'express';
import { adminService } from './admin.service';
import { orderService } from '../order/order.service';
import { reviewService } from '../review/review.service';
import { analyticsService } from '../analytics/analytics.service';
import { asyncHandler } from '../../utils/asyncHandler';
import { normaliseDiscountValue } from './admin.validation';
import { OrderStatus, ReviewStatus, ORDER_STATUSES } from '../../config/constants';

function parseImages(input?: string): string[] {
  if (!input) return [];
  return input
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseDate(value?: string): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

export const adminController = {
  // ───────── Dashboard ─────────
  dashboard: asyncHandler(async (_req: Request, res: Response) => {
    const summary = await analyticsService.dashboardSummary();
    res.render('admin/dashboard', {
      title: 'Admin · Dashboard',
      summary,
      layout: 'layouts/admin',
    });
  }),

  // ───────── Products ─────────
  listProducts: asyncHandler(async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const products = await adminService.listProducts(q);
    res.render('admin/products/list', {
      title: 'Admin · Products',
      products,
      q,
      layout: 'layouts/admin',
    });
  }),

  newProduct: asyncHandler(async (_req: Request, res: Response) => {
    const categories = await adminService.listCategories();
    res.render('admin/products/form', {
      title: 'New product',
      product: null,
      categories,
      errors: {},
      layout: 'layouts/admin',
    });
  }),

  createProduct: asyncHandler(async (req: Request, res: Response) => {
    const b = req.body;
    await adminService.createProduct({
      ...b,
      imageUrls: parseImages(b.images),
    });
    req.flash?.('success', 'Product created');
    res.redirect('/admin/products');
  }),

  editProduct: asyncHandler(async (req: Request, res: Response) => {
    const [product, categories] = await Promise.all([
      adminService.getProduct(req.params.id),
      adminService.listCategories(),
    ]);
    res.render('admin/products/form', {
      title: `Edit · ${product.name}`,
      product,
      categories,
      errors: {},
      layout: 'layouts/admin',
    });
  }),

  updateProduct: asyncHandler(async (req: Request, res: Response) => {
    const b = req.body;
    await adminService.updateProduct(req.params.id, { ...b, imageUrls: parseImages(b.images) });
    req.flash?.('success', 'Product updated');
    res.redirect('/admin/products');
  }),

  deleteProduct: asyncHandler(async (req: Request, res: Response) => {
    await adminService.deleteProduct(req.params.id);
    req.flash?.('info', 'Product deleted');
    res.redirect('/admin/products');
  }),

  // ───────── Inventory ─────────
  inventory: asyncHandler(async (_req: Request, res: Response) => {
    const products = await adminService.listProducts();
    res.render('admin/inventory', {
      title: 'Admin · Inventory',
      products,
      layout: 'layouts/admin',
    });
  }),

  adjustStock: asyncHandler(async (req: Request, res: Response) => {
    await adminService.adjustStock(req.params.id, Number(req.body.stock));
    req.flash?.('success', 'Stock updated');
    res.redirect('/admin/inventory');
  }),

  // ───────── Categories ─────────
  listCategories: asyncHandler(async (_req: Request, res: Response) => {
    const categories = await adminService.listCategories();
    res.render('admin/categories', {
      title: 'Admin · Categories',
      categories,
      errors: {},
      layout: 'layouts/admin',
    });
  }),

  createCategory: asyncHandler(async (req: Request, res: Response) => {
    await adminService.createCategory(req.body);
    req.flash?.('success', 'Category created');
    res.redirect('/admin/categories');
  }),

  updateCategory: asyncHandler(async (req: Request, res: Response) => {
    await adminService.updateCategory(req.params.id, req.body);
    req.flash?.('success', 'Category updated');
    res.redirect('/admin/categories');
  }),

  deleteCategory: asyncHandler(async (req: Request, res: Response) => {
    await adminService.deleteCategory(req.params.id);
    req.flash?.('info', 'Category deleted');
    res.redirect('/admin/categories');
  }),

  // ───────── Orders ─────────
  listOrders: asyncHandler(async (req: Request, res: Response) => {
    const status = req.query.status as OrderStatus | undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const orders = await orderService.listAll({ status, q });
    res.render('admin/orders/list', {
      title: 'Admin · Orders',
      orders,
      status,
      q,
      statuses: ORDER_STATUSES,
      layout: 'layouts/admin',
    });
  }),

  orderDetail: asyncHandler(async (req: Request, res: Response) => {
    const order = await orderService.getById(req.params.id);
    res.render('admin/orders/detail', {
      title: `Admin · Order ${order.orderNumber}`,
      order,
      statuses: ORDER_STATUSES,
      layout: 'layouts/admin',
    });
  }),

  updateOrderStatus: asyncHandler(async (req: Request, res: Response) => {
    await orderService.updateStatus(
      req.params.id,
      req.body.status as OrderStatus,
      req.body.trackingNumber || undefined
    );
    req.flash?.('success', 'Order status updated');
    res.redirect(`/admin/orders/${req.params.id}`);
  }),

  // ───────── Customers ─────────
  listCustomers: asyncHandler(async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const customers = await adminService.listCustomers(q);
    res.render('admin/customers/list', {
      title: 'Admin · Customers',
      customers,
      q,
      layout: 'layouts/admin',
    });
  }),

  customerDetail: asyncHandler(async (req: Request, res: Response) => {
    const customer = await adminService.getCustomer(req.params.id);
    res.render('admin/customers/detail', {
      title: `Admin · ${customer.firstName} ${customer.lastName}`,
      customer,
      layout: 'layouts/admin',
    });
  }),

  toggleCustomer: asyncHandler(async (req: Request, res: Response) => {
    await adminService.setCustomerActive(req.params.id, req.body.isActive === 'true');
    req.flash?.('success', 'Customer updated');
    res.redirect(`/admin/customers/${req.params.id}`);
  }),

  // ───────── Discounts ─────────
  listDiscounts: asyncHandler(async (_req: Request, res: Response) => {
    const discounts = await adminService.listDiscounts();
    res.render('admin/discounts', {
      title: 'Admin · Discounts',
      discounts,
      errors: {},
      layout: 'layouts/admin',
    });
  }),

  createDiscount: asyncHandler(async (req: Request, res: Response) => {
    const b = req.body;
    await adminService.createDiscount({
      code: b.code,
      description: b.description,
      type: b.type,
      value: normaliseDiscountValue(b.type, Number(b.value)),
      minSpend: b.minSpend,
      maxRedemptions: b.maxRedemptions,
      startsAt: parseDate(b.startsAt),
      expiresAt: parseDate(b.expiresAt),
      isActive: b.isActive,
    });
    req.flash?.('success', 'Discount created');
    res.redirect('/admin/discounts');
  }),

  toggleDiscount: asyncHandler(async (req: Request, res: Response) => {
    await adminService.toggleDiscount(req.params.id);
    res.redirect('/admin/discounts');
  }),

  deleteDiscount: asyncHandler(async (req: Request, res: Response) => {
    await adminService.deleteDiscount(req.params.id);
    req.flash?.('info', 'Discount deleted');
    res.redirect('/admin/discounts');
  }),

  // ───────── Promotions ─────────
  listPromotions: asyncHandler(async (_req: Request, res: Response) => {
    const promotions = await adminService.listPromotions();
    res.render('admin/promotions', {
      title: 'Admin · Promotions',
      promotions,
      errors: {},
      layout: 'layouts/admin',
    });
  }),

  createPromotion: asyncHandler(async (req: Request, res: Response) => {
    await adminService.createPromotion(req.body);
    req.flash?.('success', 'Promotion created');
    res.redirect('/admin/promotions');
  }),

  deletePromotion: asyncHandler(async (req: Request, res: Response) => {
    await adminService.deletePromotion(req.params.id);
    req.flash?.('info', 'Promotion deleted');
    res.redirect('/admin/promotions');
  }),

  // ───────── Reviews ─────────
  listReviews: asyncHandler(async (req: Request, res: Response) => {
    const status = req.query.status as ReviewStatus | undefined;
    const reviews = await reviewService.listAll(status);
    res.render('admin/reviews', {
      title: 'Admin · Reviews',
      reviews,
      status,
      layout: 'layouts/admin',
    });
  }),

  moderateReview: asyncHandler(async (req: Request, res: Response) => {
    await reviewService.setStatus(req.params.id, req.body.status as ReviewStatus);
    req.flash?.('success', 'Review moderated');
    res.redirect('/admin/reviews');
  }),

  deleteReview: asyncHandler(async (req: Request, res: Response) => {
    await reviewService.remove(req.params.id);
    req.flash?.('info', 'Review deleted');
    res.redirect('/admin/reviews');
  }),

  // ───────── Analytics ─────────
  analytics: asyncHandler(async (_req: Request, res: Response) => {
    const summary = await analyticsService.dashboardSummary();
    res.render('admin/analytics', {
      title: 'Admin · Analytics',
      summary,
      layout: 'layouts/admin',
    });
  }),
};
