import { z } from 'zod';

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(120),
  line1: z.string().trim().min(1, 'Address line 1 is required').max(160),
  line2: z.string().trim().max(160).optional().or(z.literal('')),
  city: z.string().trim().min(1, 'City is required').max(80),
  state: z.string().trim().max(80).optional().or(z.literal('')),
  postalCode: z.string().trim().min(2, 'Postcode is required').max(20),
  country: z.string().trim().min(1, 'Country is required').max(80),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  discountCode: z.string().trim().max(40).optional().or(z.literal('')),
  saveAddress: z.coerce.boolean().optional(),
  // Card fields (stub gateway). Never logged or persisted.
  cardNumber: z.string().trim().min(12, 'Enter a valid card number').max(25),
  cardName: z.string().trim().min(1, 'Name on card is required').max(120),
  cardExpiry: z.string().trim().min(3, 'Enter expiry (MM/YY)').max(7),
  cardCvc: z.string().trim().min(3, 'Enter CVC').max(4),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED']),
  trackingNumber: z.string().trim().max(60).optional().or(z.literal('')),
});
