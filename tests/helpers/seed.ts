import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export const TEST_ADMIN = { email: 'admin@test.local', password: 'Admin@1234' };
export const TEST_CUSTOMER = { email: 'customer@test.local', password: 'Customer@1234' };

/** Deterministic baseline data shared across the test suite. */
export async function seedTestData() {
  // Clean (ignore errors on first run)
  await prisma.orderEvent.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.order.deleteMany();
  await prisma.review.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.analyticsEvent.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.discount.deleteMany();
  await prisma.promotion.deleteMany();
  await prisma.address.deleteMany();
  await prisma.user.deleteMany();

  await prisma.user.create({
    data: {
      email: TEST_ADMIN.email,
      passwordHash: await bcrypt.hash(TEST_ADMIN.password, 4),
      firstName: 'Test',
      lastName: 'Admin',
      role: 'ADMIN',
    },
  });

  const category = await prisma.category.create({
    data: { name: 'Skincare', slug: 'skincare', description: 'Test skincare' },
  });

  await prisma.product.create({
    data: {
      name: 'Test Serum',
      slug: 'test-serum',
      brand: 'TestBrand',
      shortDescription: 'A test serum',
      description: 'A great test serum for unit tests.',
      price: 2000, // £20.00
      sku: 'TEST-SERUM-001',
      stock: 50,
      isFeatured: true,
      categoryId: category.id,
      images: { create: [{ url: 'https://example.com/serum.jpg', position: 0, isPrimary: true }] },
    },
  });

  await prisma.product.create({
    data: {
      name: 'Test Cream',
      slug: 'test-cream',
      brand: 'TestBrand',
      shortDescription: 'A test cream',
      description: 'A rich test cream for unit tests.',
      price: 3000, // £30.00
      sku: 'TEST-CREAM-001',
      stock: 5,
      categoryId: category.id,
    },
  });

  await prisma.discount.create({
    data: {
      code: 'TEST10',
      description: '10% off',
      type: 'PERCENTAGE',
      value: 10,
      minSpend: 0,
      isActive: true,
    },
  });

  await prisma.$disconnect();
}
