import { prisma } from '../../lib/prisma';
import { BadRequestError, NotFoundError } from '../../utils/errors';
import { SHIPPING, TAX_RATE } from '../../config/constants';
import { discountService } from '../discount/discount.service';

export interface CartTotals {
  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  total: number;
  discountCode?: string;
  discountId?: string;
}

export const cartService = {
  /** Ensure the user has a cart row and return it (with items). */
  async getOrCreateCart(userId: string) {
    let cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          orderBy: { createdAt: 'asc' },
          include: {
            product: {
              include: { images: { orderBy: { position: 'asc' }, take: 1 } },
            },
          },
        },
      },
    });
    if (!cart) {
      await prisma.cart.create({ data: { userId } });
      cart = await prisma.cart.findUnique({
        where: { userId },
        include: {
          items: {
            include: { product: { include: { images: { take: 1 } } } },
          },
        },
      });
    }
    return cart!;
  },

  /** Add a product to the cart (or increment quantity), respecting stock. */
  async addItem(userId: string, productId: string, quantity = 1) {
    if (quantity < 1) throw new BadRequestError('Quantity must be at least 1');

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive) throw new NotFoundError('Product not found');

    const cart = await this.getOrCreateCart(userId);
    const existing = cart.items.find((i) => i.productId === productId);
    const desiredQty = (existing?.quantity ?? 0) + quantity;

    if (desiredQty > product.stock) {
      throw new BadRequestError(
        product.stock === 0
          ? 'This product is out of stock'
          : `Only ${product.stock} item(s) available`
      );
    }

    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: desiredQty },
      });
    } else {
      await prisma.cartItem.create({
        data: { cartId: cart.id, productId, quantity },
      });
    }
    return this.getOrCreateCart(userId);
  },

  /** Set an absolute quantity for a cart item (0 removes it). */
  async updateItem(userId: string, itemId: string, quantity: number) {
    const cart = await this.getOrCreateCart(userId);
    const item = cart.items.find((i) => i.id === itemId);
    if (!item) throw new NotFoundError('Cart item not found');

    if (quantity <= 0) {
      await prisma.cartItem.delete({ where: { id: item.id } });
      return this.getOrCreateCart(userId);
    }
    if (quantity > item.product.stock) {
      throw new BadRequestError(`Only ${item.product.stock} item(s) available`);
    }
    await prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });
    return this.getOrCreateCart(userId);
  },

  async removeItem(userId: string, itemId: string) {
    const cart = await this.getOrCreateCart(userId);
    const item = cart.items.find((i) => i.id === itemId);
    if (!item) throw new NotFoundError('Cart item not found');
    await prisma.cartItem.delete({ where: { id: item.id } });
    return this.getOrCreateCart(userId);
  },

  async clear(userId: string) {
    const cart = await this.getOrCreateCart(userId);
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  },

  /**
   * The pricing engine — single source of truth for subtotal, discount,
   * shipping, tax and grand total. Shared by the cart view and checkout.
   */
  async computeTotals(
    items: { quantity: number; product: { price: number } }[],
    discountCode?: string
  ): Promise<CartTotals> {
    const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);

    let discountAmount = 0;
    let appliedCode: string | undefined;
    let discountId: string | undefined;

    if (discountCode) {
      const result = await discountService.evaluate(discountCode, subtotal);
      if (result.valid) {
        discountAmount = result.amount;
        appliedCode = result.discount!.code;
        discountId = result.discount!.id;
      }
    }

    const discountedSubtotal = Math.max(0, subtotal - discountAmount);
    const shippingAmount =
      subtotal === 0 || discountedSubtotal >= SHIPPING.FREE_THRESHOLD
        ? 0
        : SHIPPING.STANDARD_RATE;
    const taxAmount = Math.round(discountedSubtotal * TAX_RATE);
    const total = discountedSubtotal + shippingAmount + taxAmount;

    return {
      subtotal,
      discountAmount,
      shippingAmount,
      taxAmount,
      total,
      discountCode: appliedCode,
      discountId,
    };
  },

  itemCount(items: { quantity: number }[]): number {
    return items.reduce((s, i) => s + i.quantity, 0);
  },
};
