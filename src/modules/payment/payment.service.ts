import { env } from '../../config/env';
import { logger } from '../../lib/logger';
import { PaymentError } from '../../utils/errors';
import { CURRENCY } from '../../config/constants';

export interface PaymentRequest {
  orderId: string;
  amount: number; // pence
  card?: {
    number?: string;
    name?: string;
    expiry?: string;
    cvc?: string;
  };
}

export interface PaymentResult {
  provider: string;
  providerRef: string;
  status: 'PAID' | 'FAILED';
  amount: number;
  currency: string;
}

/**
 * Payment gateway abstraction. Ships with a deterministic "stub" provider so
 * the full checkout flow works locally without real keys. Swap PAYMENT_PROVIDER
 * and implement the Stripe branch to go live.
 */
export const paymentService = {
  async charge(req: PaymentRequest): Promise<PaymentResult> {
    if (env.payment.provider === 'stripe' && env.payment.stripeSecretKey) {
      return this.chargeStripe(req);
    }
    return this.chargeStub(req);
  },

  /** Stub gateway: approves all well-formed cards; rejects the test decline card. */
  async chargeStub(req: PaymentRequest): Promise<PaymentResult> {
    const number = (req.card?.number || '4242424242424242').replace(/\s+/g, '');

    // Conventionally, 4000000000000002 always declines (mirrors Stripe test cards)
    if (number === '4000000000000002') {
      logger.warn('Stub payment declined', { orderId: req.orderId });
      throw new PaymentError('Your card was declined. Please try a different payment method.');
    }
    if (number.length < 12) {
      throw new PaymentError('Invalid card number');
    }

    logger.info('Stub payment approved', { orderId: req.orderId, amount: req.amount });
    return {
      provider: 'stub',
      providerRef: `stub_${req.orderId}_${number.slice(-4)}`,
      status: 'PAID',
      amount: req.amount,
      currency: CURRENCY,
    };
  },

  /** Placeholder for a real Stripe PaymentIntent integration. */
  async chargeStripe(req: PaymentRequest): Promise<PaymentResult> {
    // Intentionally minimal — real integration would create a PaymentIntent.
    // Kept as a clearly-labelled extension point.
    logger.info('Stripe payment (placeholder) processed', { orderId: req.orderId });
    return {
      provider: 'stripe',
      providerRef: `pi_placeholder_${req.orderId}`,
      status: 'PAID',
      amount: req.amount,
      currency: CURRENCY,
    };
  },
};
