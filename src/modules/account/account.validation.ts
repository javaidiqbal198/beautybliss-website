import { z } from 'zod';

export const profileSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(60),
  lastName: z.string().trim().min(1, 'Last name is required').max(60),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
});

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Password must contain a letter')
      .regex(/[0-9]/, 'Password must contain a number'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const addressSchema = z.object({
  label: z.string().trim().max(40).optional().or(z.literal('')),
  fullName: z.string().trim().min(1, 'Full name is required').max(120),
  line1: z.string().trim().min(1, 'Address line 1 is required').max(160),
  line2: z.string().trim().max(160).optional().or(z.literal('')),
  city: z.string().trim().min(1, 'City is required').max(80),
  state: z.string().trim().max(80).optional().or(z.literal('')),
  postalCode: z.string().trim().min(2, 'Postcode is required').max(20),
  country: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  isDefault: z.coerce.boolean().optional(),
});
