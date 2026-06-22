/**
 * Enum-like constants. SQLite has no native enum support, so these string
 * unions are the single source of truth, enforced via Zod at the edges.
 */

export const ROLES = ['CUSTOMER', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const DISCOUNT_TYPES = ['PERCENTAGE', 'FIXED'] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const ORDER_STATUSES = [
  'PENDING',
  'PAID',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Valid forward transitions for order status (admin-controlled). */
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PAID', 'CANCELLED'],
  PAID: ['PROCESSING', 'REFUNDED', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED', 'REFUNDED'],
  SHIPPED: ['DELIVERED', 'REFUNDED'],
  DELIVERED: ['REFUNDED'],
  CANCELLED: [],
  REFUNDED: [],
};

export const PAYMENT_STATUSES = ['PENDING', 'AUTHORIZED', 'PAID', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const REVIEW_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const ANALYTICS_EVENTS = {
  PAGE_VIEW: 'PAGE_VIEW',
  ADD_TO_CART: 'ADD_TO_CART',
  REMOVE_FROM_CART: 'REMOVE_FROM_CART',
  ADD_TO_WISHLIST: 'ADD_TO_WISHLIST',
  CHECKOUT_START: 'CHECKOUT_START',
  PURCHASE: 'PURCHASE',
  SIGNUP: 'SIGNUP',
  LOGIN: 'LOGIN',
} as const;

/** Flat shipping & tax rules (kept simple and configurable). */
export const SHIPPING = {
  FREE_THRESHOLD: 5000, // free shipping over £50.00
  STANDARD_RATE: 499, // £4.99
};

export const TAX_RATE = 0.2; // 20% VAT, applied on the discounted subtotal

export const CURRENCY = 'GBP';
export const CURRENCY_SYMBOL = '£';

export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 12,
  MAX_PAGE_SIZE: 60,
};
