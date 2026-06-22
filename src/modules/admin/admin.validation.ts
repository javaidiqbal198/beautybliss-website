import { z } from 'zod';

const moneyToPence = z
  .union([z.string(), z.number()])
  .transform((v) => Math.round(Number(v) * 100))
  .refine((n) => Number.isFinite(n) && n >= 0, 'Enter a valid amount');

export const productSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(160),
  brand: z.string().trim().max(80).optional().or(z.literal('')),
  shortDescription: z.string().trim().max(300).optional().or(z.literal('')),
  description: z.string().trim().min(1, 'Description is required'),
  price: moneyToPence,
  compareAtPrice: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v === undefined || v === '' ? null : Math.round(Number(v) * 100))),
  sku: z.string().trim().min(1, 'SKU is required').max(60),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  lowStockAlert: z.coerce.number().int().min(0).optional(),
  categoryId: z.string().min(1, 'Choose a category'),
  isActive: z.coerce.boolean().optional(),
  isFeatured: z.coerce.boolean().optional(),
  metaTitle: z.string().trim().max(160).optional().or(z.literal('')),
  metaDescription: z.string().trim().max(300).optional().or(z.literal('')),
  images: z.string().optional(), // newline/comma separated URLs
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  imageUrl: z.string().trim().url('Enter a valid URL').optional().or(z.literal('')),
  isActive: z.coerce.boolean().optional(),
});

export const discountSchema = z.object({
  code: z.string().trim().min(2, 'Code is required').max(40),
  description: z.string().trim().max(200).optional().or(z.literal('')),
  type: z.enum(['PERCENTAGE', 'FIXED']),
  value: z.coerce.number().min(1, 'Enter a value'),
  minSpend: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v === undefined || v === '' ? 0 : Math.round(Number(v) * 100))),
  maxRedemptions: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v === undefined || v === '' ? null : Math.trunc(Number(v)))),
  startsAt: z.string().optional().or(z.literal('')),
  expiresAt: z.string().optional().or(z.literal('')),
  isActive: z.coerce.boolean().optional(),
});

export const promotionSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
  description: z.string().trim().max(300).optional().or(z.literal('')),
  bannerImage: z.string().trim().url().optional().or(z.literal('')),
  linkUrl: z.string().trim().optional().or(z.literal('')),
  position: z.coerce.number().int().optional(),
  isActive: z.coerce.boolean().optional(),
});

/** Parse the discount value: percentages stay as-is, fixed converts to pence. */
export function normaliseDiscountValue(type: string, value: number): number {
  return type === 'FIXED' ? Math.round(value * 100) : Math.round(value);
}
