import { Request, Response } from 'express';
import { accountService } from './account.service';
import { orderService } from '../order/order.service';
import { wishlistService } from '../wishlist/wishlist.service';
import { asyncHandler } from '../../utils/asyncHandler';

export const accountController = {
  dashboard: asyncHandler(async (req: Request, res: Response) => {
    const [profile, orders, wishlistCount] = await Promise.all([
      accountService.getProfile(req.user!.id),
      orderService.getUserOrders(req.user!.id),
      wishlistService.count(req.user!.id),
    ]);
    res.render('storefront/account/dashboard', {
      title: 'My account',
      profile,
      recentOrders: orders.slice(0, 5),
      orderCount: orders.length,
      wishlistCount,
      layout: 'layouts/main',
    });
  }),

  showProfile: asyncHandler(async (req: Request, res: Response) => {
    const profile = await accountService.getProfile(req.user!.id);
    res.render('storefront/account/profile', {
      title: 'Profile settings',
      profile,
      errors: {},
      layout: 'layouts/main',
    });
  }),

  updateProfile: asyncHandler(async (req: Request, res: Response) => {
    await accountService.updateProfile(req.user!.id, req.body);
    req.flash?.('success', 'Profile updated');
    res.redirect('/account/profile');
  }),

  changePassword: asyncHandler(async (req: Request, res: Response) => {
    await accountService.changePassword(
      req.user!.id,
      req.body.currentPassword,
      req.body.newPassword
    );
    req.flash?.('success', 'Password changed successfully');
    res.redirect('/account/profile');
  }),

  // ---- Addresses ----
  listAddresses: asyncHandler(async (req: Request, res: Response) => {
    const addresses = await accountService.listAddresses(req.user!.id);
    res.render('storefront/account/addresses', {
      title: 'Saved addresses',
      addresses,
      errors: {},
      layout: 'layouts/main',
    });
  }),

  addAddress: asyncHandler(async (req: Request, res: Response) => {
    await accountService.addAddress(req.user!.id, req.body);
    req.flash?.('success', 'Address saved');
    res.redirect('/account/addresses');
  }),

  deleteAddress: asyncHandler(async (req: Request, res: Response) => {
    await accountService.deleteAddress(req.user!.id, req.params.id);
    req.flash?.('info', 'Address removed');
    res.redirect('/account/addresses');
  }),

  // ---- Orders & tracking ----
  listOrders: asyncHandler(async (req: Request, res: Response) => {
    const orders = await orderService.getUserOrders(req.user!.id);
    res.render('storefront/account/orders', {
      title: 'My orders',
      orders,
      layout: 'layouts/main',
    });
  }),

  orderDetail: asyncHandler(async (req: Request, res: Response) => {
    const order = await orderService.getUserOrderByNumber(req.user!.id, req.params.orderNumber);
    res.render('storefront/account/order-detail', {
      title: `Order ${order.orderNumber}`,
      order,
      justPlaced: req.query.placed === '1',
      layout: 'layouts/main',
    });
  }),

  // ---- API ----
  apiProfile: asyncHandler(async (req: Request, res: Response) => {
    res.json({ success: true, data: await accountService.getProfile(req.user!.id) });
  }),
  apiOrders: asyncHandler(async (req: Request, res: Response) => {
    res.json({ success: true, data: await orderService.getUserOrders(req.user!.id) });
  }),
  apiOrderDetail: asyncHandler(async (req: Request, res: Response) => {
    const order = await orderService.getUserOrderByNumber(req.user!.id, req.params.orderNumber);
    res.json({ success: true, data: order });
  }),
};
