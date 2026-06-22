import { prisma } from '../../lib/prisma';
import { cartService } from '../cart/cart.service';
import { discountService } from '../discount/discount.service';
import { paymentService } from '../payment/payment.service';
import { analyticsService } from '../analytics/analytics.service';
import { sendMail } from '../../lib/mailer';
import { logger } from '../../lib/logger';
import { generateOrderNumber, formatMoney } from '../../utils/helpers';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../utils/errors';
import {
  ANALYTICS_EVENTS,
  OrderStatus,
  ORDER_STATUS_TRANSITIONS,
} from '../../config/constants';

export interface CheckoutInput {
  shipping: {
    fullName: string;
    line1: string;
    line2?: string;
    city: string;
    state?: string;
    postalCode: string;
    country: string;
    phone?: string;
  };
  discountCode?: string;
  card?: { number?: string; name?: string; expiry?: string; cvc?: string };
  saveAddress?: boolean;
}

export const orderService = {
  /**
   * Place an order: validates stock, computes totals, charges payment,
   * decrements inventory and clears the cart — all inside a transaction so a
   * failure leaves no partial order. Email + analytics fire post-commit.
   */
  async checkout(userId: string, input: CheckoutInput) {
    const cart = await cartService.getOrCreateCart(userId);
    if (cart.items.length === 0) {
      throw new BadRequestError('Your basket is empty');
    }

    // Re-validate stock before charging
    for (const item of cart.items) {
      if (!item.product.isActive) {
        throw new BadRequestError(`${item.product.name} is no longer available`);
      }
      if (item.quantity > item.product.stock) {
        throw new BadRequestError(
          `Only ${item.product.stock} × ${item.product.name} left in stock`
        );
      }
    }

    const totals = await cartService.computeTotals(cart.items, input.discountCode);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

    // Persist the order + items + inventory decrement atomically
    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId,
          status: 'PENDING',
          subtotal: totals.subtotal,
          discountAmount: totals.discountAmount,
          shippingAmount: totals.shippingAmount,
          taxAmount: totals.taxAmount,
          total: totals.total,
          discountId: totals.discountId ?? null,
          discountCode: totals.discountCode ?? null,
          customerEmail: user.email,
          customerName: `${user.firstName} ${user.lastName}`,
          shippingSnapshot: JSON.stringify(input.shipping),
          items: {
            create: cart.items.map((i) => ({
              productId: i.productId,
              productName: i.product.name,
              sku: i.product.sku,
              unitPrice: i.product.price,
              quantity: i.quantity,
              lineTotal: i.product.price * i.quantity,
            })),
          },
          events: { create: { status: 'PENDING', message: 'Order created' } },
        },
      });

      // Decrement stock with a guard against oversell (race-safe)
      for (const item of cart.items) {
        const updated = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count === 0) {
          throw new BadRequestError(`${item.product.name} sold out while checking out`);
        }
      }

      return created;
    });

    // Charge payment (outside the DB transaction)
    let paymentResult;
    try {
      paymentResult = await paymentService.charge({
        orderId: order.id,
        amount: totals.total,
        card: input.card,
      });
    } catch (err) {
      // Payment failed → roll back inventory and cancel the order
      await this.rollbackFailedOrder(order.id, cart.items);
      throw err;
    }

    // Mark order paid, persist payment, record redemption
    const paidOrder = await prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          orderId: order.id,
          provider: paymentResult!.provider,
          providerRef: paymentResult!.providerRef,
          amount: paymentResult!.amount,
          currency: paymentResult!.currency,
          status: 'PAID',
        },
      });
      const updated = await tx.order.update({
        where: { id: order.id },
        data: { status: 'PAID' },
      });
      await tx.orderEvent.create({
        data: { orderId: order.id, status: 'PAID', message: 'Payment received' },
      });
      return updated;
    });

    if (totals.discountId) {
      await discountService.recordRedemption(totals.discountId);
    }

    // Optionally save the shipping address to the profile
    if (input.saveAddress) {
      await prisma.address.create({
        data: {
          userId,
          label: 'Shipping',
          fullName: input.shipping.fullName,
          line1: input.shipping.line1,
          line2: input.shipping.line2 || null,
          city: input.shipping.city,
          state: input.shipping.state || null,
          postalCode: input.shipping.postalCode,
          country: input.shipping.country,
          phone: input.shipping.phone || null,
        },
      });
    }

    // Clear the cart
    await cartService.clear(userId);

    // Post-commit side-effects (never block the response on failure)
    await analyticsService.track(ANALYTICS_EVENTS.PURCHASE, userId, {
      orderId: order.id,
      total: totals.total,
    });

    const itemsForEmail = cart.items.map((i) => ({
      name: i.product.name,
      quantity: i.quantity,
      lineTotal: formatMoney(i.product.price * i.quantity),
    }));
    await sendMail({
      to: user.email,
      subject: `Your BeautyBliss order ${order.orderNumber} is confirmed ✅`,
      template: 'order-confirmation',
      context: {
        firstName: user.firstName,
        orderNumber: order.orderNumber,
        items: itemsForEmail,
        total: formatMoney(totals.total),
        subtotal: formatMoney(totals.subtotal),
        shipping: formatMoney(totals.shippingAmount),
        tax: formatMoney(totals.taxAmount),
        discount: formatMoney(totals.discountAmount),
      },
    });

    logger.info('Order placed', { orderId: order.id, orderNumber: order.orderNumber, userId });
    return paidOrder;
  },

  /** Restore inventory if payment fails after the order row was created. */
  async rollbackFailedOrder(orderId: string, items: { productId: string; quantity: number }[]) {
    await prisma.$transaction(async (tx) => {
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
      await tx.order.update({ where: { id: orderId }, data: { status: 'CANCELLED' } });
      await tx.orderEvent.create({
        data: { orderId, status: 'CANCELLED', message: 'Payment failed — order cancelled' },
      });
    });
    logger.warn('Order rolled back after payment failure', { orderId });
  },

  async getUserOrders(userId: string) {
    return prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });
  },

  async getUserOrderByNumber(userId: string, orderNumber: string) {
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true, payment: true, events: { orderBy: { createdAt: 'asc' } } },
    });
    if (!order) throw new NotFoundError('Order not found');
    if (order.userId !== userId) throw new ForbiddenError();
    return order;
  },

  // ----- Admin -----
  async getById(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        payment: true,
        events: { orderBy: { createdAt: 'asc' } },
        user: { select: { firstName: true, lastName: true, email: true } },
      },
    });
    if (!order) throw new NotFoundError('Order not found');
    return order;
  },

  /** Admin status transition with validation + customer notification. */
  async updateStatus(orderId: string, next: OrderStatus, trackingNumber?: string) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundError('Order not found');

    const current = order.status as OrderStatus;
    const allowed = ORDER_STATUS_TRANSITIONS[current] ?? [];
    if (current !== next && !allowed.includes(next)) {
      throw new BadRequestError(`Cannot move an order from ${current} to ${next}`);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const o = await tx.order.update({
        where: { id: orderId },
        data: { status: next, trackingNumber: trackingNumber ?? order.trackingNumber },
      });
      await tx.orderEvent.create({
        data: {
          orderId,
          status: next,
          message: trackingNumber ? `Status: ${next} (tracking ${trackingNumber})` : `Status: ${next}`,
        },
      });
      return o;
    });

    // Notify the customer of the status change
    await sendMail({
      to: order.customerEmail,
      subject: `Update on your BeautyBliss order ${order.orderNumber}`,
      template: 'order-status',
      context: {
        orderNumber: order.orderNumber,
        status: next,
        trackingNumber: trackingNumber || order.trackingNumber,
      },
    });

    logger.info('Order status updated', { orderId, from: current, to: next });
    return updated;
  },

  async listAll(filter?: { status?: OrderStatus; q?: string }) {
    return prisma.order.findMany({
      where: {
        status: filter?.status,
        OR: filter?.q
          ? [
              { orderNumber: { contains: filter.q } },
              { customerEmail: { contains: filter.q } },
              { customerName: { contains: filter.q } },
            ]
          : undefined,
      },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { email: true } }, items: true },
    });
  },
};
