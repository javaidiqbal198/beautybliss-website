import { z } from 'zod';

export const reviewSchema = z.object({
  productId: z.string().min(1),
  slug: z.string().optional(),
  rating: z.coerce.number().int().min(1, 'Select a rating').max(5),
  title: z.string().trim().max(120).optional().or(z.literal('')),
  body: z.string().trim().min(5, 'Please write at least a few words').max(2000),
});
