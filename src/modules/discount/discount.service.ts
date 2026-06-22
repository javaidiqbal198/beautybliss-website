import { prisma } from '../../lib/prisma';
import { DiscountType } from '../../config/constants';

export interface DiscountEvaluation {
  valid: boolean;
  reason?: string;
  amount: number; // discount amount in pence
  discount?: { id: string; code: string };
}

export const discountService = {
  /**
   * Evaluate a discount code against a subtotal (in pence) without mutating
   * usage counts. Returns the computed discount amount when valid.
   */
  async evaluate(code: string, subtotal: number): Promise<DiscountEvaluation> {
    const normalized = code.trim().toUpperCase();
    const discount = await prisma.discount.findUnique({ where: { code: normalized } });

    if (!discount || !discount.isActive) {
      return { valid: false, reason: 'Invalid discount code', amount: 0 };
    }
    const now = new Date();
    if (discount.startsAt && discount.startsAt > now) {
      return { valid: false, reason: 'This code is not active yet', amount: 0 };
    }
    if (discount.expiresAt && discount.expiresAt < now) {
      return { valid: false, reason: 'This code has expired', amount: 0 };
    }
    if (discount.maxRedemptions != null && discount.timesUsed >= discount.maxRedemptions) {
      return { valid: false, reason: 'This code has reached its usage limit', amount: 0 };
    }
    if (subtotal < discount.minSpend) {
      return {
        valid: false,
        reason: `Spend at least £${(discount.minSpend / 100).toFixed(2)} to use this code`,
        amount: 0,
      };
    }

    const amount =
      (discount.type as DiscountType) === 'PERCENTAGE'
        ? Math.round((subtotal * discount.value) / 100)
        : Math.min(discount.value, subtotal);

    return {
      valid: true,
      amount,
      discount: { id: discount.id, code: discount.code },
    };
  },

  /** Atomically increment usage count when an order is placed. */
  async recordRedemption(discountId: string) {
    await prisma.discount.update({
      where: { id: discountId },
      data: { timesUsed: { increment: 1 } },
    });
  },
};
