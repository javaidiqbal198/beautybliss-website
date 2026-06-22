/**
 * Database seed — creates an admin, sample customers, categories, products,
 * reviews, discounts and promotions so the platform is demo-ready immediately.
 *
 * Run with: npm run db:seed
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@beautybliss.test';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'Admin@12345';
const ROUNDS = Number(process.env.BCRYPT_ROUNDS ?? 10);

interface SeedProduct {
  name: string;
  brand: string;
  price: number; // pounds
  compareAt?: number;
  short: string;
  description: string;
  stock: number;
  featured?: boolean;
  image: string;
}

const CATALOG: Record<string, { description: string; image: string; products: SeedProduct[] }> = {
  Skincare: {
    description: 'Cleansers, serums and moisturisers for radiant, healthy skin.',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&q=80',
    products: [
      {
        name: 'Hydra-Glow Vitamin C Serum',
        brand: 'Lumière',
        price: 28.0,
        compareAt: 35.0,
        short: 'Brightening 15% vitamin C serum for a luminous complexion.',
        description:
          'A potent yet gentle 15% vitamin C serum that brightens, evens skin tone and boosts radiance. Formulated with hyaluronic acid and vitamin E for deep hydration and antioxidant protection. Suitable for all skin types.',
        stock: 120,
        featured: true,
        image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&q=80',
      },
      {
        name: 'Velvet Dream Night Cream',
        brand: 'Lumière',
        price: 34.0,
        short: 'Rich overnight moisturiser with retinol and peptides.',
        description:
          'Wake up to smoother, plumper skin. This luxurious night cream pairs encapsulated retinol with restorative peptides and shea butter to renew skin while you sleep.',
        stock: 80,
        featured: true,
        image: 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=800&q=80',
      },
      {
        name: 'Pure Calm Gentle Cleanser',
        brand: 'Botánica',
        price: 18.0,
        short: 'Soothing gel cleanser for sensitive skin.',
        description:
          'A sulphate-free gel cleanser that removes makeup and impurities without stripping the skin. Infused with chamomile and aloe vera to calm and comfort.',
        stock: 200,
        image: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=800&q=80',
      },
      {
        name: 'Dewy Finish Hyaluronic Toner',
        brand: 'Botánica',
        price: 22.0,
        short: 'Hydrating toner that preps and plumps.',
        description:
          'A featherlight toner with three molecular weights of hyaluronic acid to flood skin with moisture and prep for serums.',
        stock: 95,
        image: 'https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?w=800&q=80',
      },
    ],
  },
  Makeup: {
    description: 'Foundations, lipsticks and palettes to express your beauty.',
    image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&q=80',
    products: [
      {
        name: 'Silk Veil Matte Foundation',
        brand: 'Aurora',
        price: 32.0,
        short: 'Buildable, long-wear matte foundation in 30 shades.',
        description:
          'A weightless, full-coverage foundation with a soft-matte finish that lasts up to 24 hours. Available across an inclusive shade range.',
        stock: 60,
        featured: true,
        image: 'https://images.unsplash.com/photo-1631214524020-7e18db9a8f92?w=800&q=80',
      },
      {
        name: 'Bloom Lip Velvet — Rosewood',
        brand: 'Aurora',
        price: 19.0,
        compareAt: 24.0,
        short: 'Creamy liquid lipstick with a comfortable matte finish.',
        description:
          'Saturated colour in one swipe. This transfer-resistant liquid lipstick glides on creamy and dries to a comfortable, non-drying matte.',
        stock: 150,
        featured: true,
        image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800&q=80',
      },
      {
        name: 'Sunset Dunes Eyeshadow Palette',
        brand: 'Aurora',
        price: 42.0,
        short: '12 warm-toned shades, matte to metallic.',
        description:
          'A versatile palette of twelve highly-pigmented warm shades, from everyday mattes to dazzling foil metallics.',
        stock: 40,
        image: 'https://images.unsplash.com/photo-1583241800698-9c2e0c3a9b8a?w=800&q=80',
      },
      {
        name: 'Luminous Touch Highlighter',
        brand: 'Glow Lab',
        price: 26.0,
        short: 'Liquid highlighter for a lit-from-within glow.',
        description:
          'A pearlescent liquid highlighter that melts into skin for a natural, dewy radiance. Wear alone or mix with foundation.',
        stock: 70,
        image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&q=80',
      },
    ],
  },
  'Hair Care': {
    description: 'Shampoos, masks and treatments for healthy, shiny hair.',
    image: 'https://images.unsplash.com/photo-1522338242992-e1a54906a8da?w=800&q=80',
    products: [
      {
        name: 'Repair & Shine Argan Mask',
        brand: 'Botánica',
        price: 24.0,
        short: 'Deep-conditioning mask for dry, damaged hair.',
        description:
          'An intensive weekly treatment with argan oil and keratin to repair, soften and add brilliant shine to stressed hair.',
        stock: 110,
        featured: true,
        image: 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=800&q=80',
      },
      {
        name: 'Volume Boost Shampoo',
        brand: 'Glow Lab',
        price: 16.0,
        short: 'Sulphate-free shampoo for fine, flat hair.',
        description:
          'A gentle, sulphate-free formula that cleanses while building weightless volume and body from root to tip.',
        stock: 130,
        image: 'https://images.unsplash.com/photo-1626766632648-1d83b1f1a3b0?w=800&q=80',
      },
    ],
  },
  Fragrance: {
    description: 'Signature scents and eau de parfums to define your presence.',
    image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=800&q=80',
    products: [
      {
        name: 'Midnight Bloom Eau de Parfum',
        brand: 'Lumière',
        price: 68.0,
        compareAt: 80.0,
        short: 'A sensual floral-oriental with jasmine and amber.',
        description:
          'An intoxicating eau de parfum opening with bergamot, blooming into jasmine and tuberose, and settling on a warm base of amber and vanilla.',
        stock: 35,
        featured: true,
        image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=800&q=80',
      },
      {
        name: 'Citrus Verde Cologne',
        brand: 'Aurora',
        price: 52.0,
        short: 'Fresh, crisp unisex cologne for everyday wear.',
        description:
          'A bright, energising blend of grapefruit, neroli and green tea with a clean musk finish. Unisex and effortlessly fresh.',
        stock: 50,
        image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=800&q=80',
      },
    ],
  },
};

async function main() {
  console.log('🌱 Seeding BeautyBliss database…');

  // Clean (idempotent reseed) — order respects FK constraints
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

  // Admin
  const admin = await prisma.user.create({
    data: {
      email: ADMIN_EMAIL,
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, ROUNDS),
      firstName: 'Site',
      lastName: 'Admin',
      role: 'ADMIN',
    },
  });
  console.log(`  ✓ Admin: ${admin.email} / ${ADMIN_PASSWORD}`);

  // Demo customers
  const customerPassword = 'Customer@123';
  const customers = await Promise.all(
    [
      { email: 'jane@example.com', firstName: 'Jane', lastName: 'Doe' },
      { email: 'sara@example.com', firstName: 'Sara', lastName: 'Khan' },
      { email: 'mia@example.com', firstName: 'Mia', lastName: 'Lopez' },
    ].map(async (c) =>
      prisma.user.create({
        data: {
          ...c,
          passwordHash: await bcrypt.hash(customerPassword, ROUNDS),
          role: 'CUSTOMER',
          cart: { create: {} },
        },
      })
    )
  );
  console.log(`  ✓ ${customers.length} demo customers (password: ${customerPassword})`);

  // Categories + products
  const allProducts: { id: string; name: string }[] = [];
  for (const [catName, cat] of Object.entries(CATALOG)) {
    const category = await prisma.category.create({
      data: {
        name: catName,
        slug: slugify(catName),
        description: cat.description,
        imageUrl: cat.image,
      },
    });

    for (const p of cat.products) {
      const sku = `${slugify(p.brand).slice(0, 3).toUpperCase()}-${slugify(p.name).slice(0, 6).toUpperCase()}-${Math.floor(Math.random() * 9000 + 1000)}`;
      const product = await prisma.product.create({
        data: {
          name: p.name,
          slug: slugify(p.name),
          brand: p.brand,
          shortDescription: p.short,
          description: p.description,
          price: Math.round(p.price * 100),
          compareAtPrice: p.compareAt ? Math.round(p.compareAt * 100) : null,
          sku,
          stock: p.stock,
          isFeatured: Boolean(p.featured),
          categoryId: category.id,
          metaTitle: `${p.name} | BeautyBliss`,
          metaDescription: p.short,
          images: {
            create: [{ url: p.image, alt: p.name, position: 0, isPrimary: true }],
          },
        },
      });
      allProducts.push({ id: product.id, name: product.name });
    }
    console.log(`  ✓ Category "${catName}" with ${cat.products.length} products`);
  }

  // Discounts
  await prisma.discount.createMany({
    data: [
      {
        code: 'WELCOME10',
        description: '10% off your first order',
        type: 'PERCENTAGE',
        value: 10,
        minSpend: 0,
        isActive: true,
      },
      {
        code: 'GLOW20',
        description: '20% off orders over £40',
        type: 'PERCENTAGE',
        value: 20,
        minSpend: 4000,
        isActive: true,
      },
      {
        code: 'FIVER',
        description: '£5 off orders over £30',
        type: 'FIXED',
        value: 500,
        minSpend: 3000,
        isActive: true,
      },
    ],
  });
  console.log('  ✓ 3 discount codes (WELCOME10, GLOW20, FIVER)');

  // Promotions
  await prisma.promotion.createMany({
    data: [
      {
        title: 'Summer Glow Sale — up to 25% off',
        description: 'Limited-time savings across skincare and makeup.',
        linkUrl: '/products?featured=1',
        position: 0,
        isActive: true,
      },
      {
        title: 'Free UK delivery over £50',
        description: 'Treat yourself — delivery is on us.',
        linkUrl: '/products',
        position: 1,
        isActive: true,
      },
    ],
  });
  console.log('  ✓ 2 promotions');

  // A sample paid order for Jane (so reviews & analytics have data)
  const jane = customers[0];
  const sampleItems = allProducts.slice(0, 2);
  const products = await prisma.product.findMany({
    where: { id: { in: sampleItems.map((p) => p.id) } },
  });
  const subtotal = products.reduce((s, p) => s + p.price, 0);
  const order = await prisma.order.create({
    data: {
      orderNumber: 'BB-SEED-0001',
      userId: jane.id,
      status: 'DELIVERED',
      subtotal,
      discountAmount: 0,
      shippingAmount: 0,
      taxAmount: Math.round(subtotal * 0.2),
      total: subtotal + Math.round(subtotal * 0.2),
      customerEmail: jane.email,
      customerName: `${jane.firstName} ${jane.lastName}`,
      shippingSnapshot: JSON.stringify({
        fullName: 'Jane Doe',
        line1: '14 Rose Lane',
        city: 'London',
        postalCode: 'E1 6AN',
        country: 'United Kingdom',
      }),
      items: {
        create: products.map((p) => ({
          productId: p.id,
          productName: p.name,
          sku: p.sku,
          unitPrice: p.price,
          quantity: 1,
          lineTotal: p.price,
        })),
      },
      payment: {
        create: {
          provider: 'stub',
          providerRef: 'stub_seed_4242',
          amount: subtotal + Math.round(subtotal * 0.2),
          currency: 'GBP',
          status: 'PAID',
        },
      },
      events: {
        create: [
          { status: 'PENDING', message: 'Order created' },
          { status: 'PAID', message: 'Payment received' },
          { status: 'SHIPPED', message: 'Dispatched' },
          { status: 'DELIVERED', message: 'Delivered' },
        ],
      },
    },
  });
  console.log(`  ✓ Sample delivered order ${order.orderNumber} for ${jane.email}`);

  // Reviews on the purchased products (verified purchase)
  for (const p of products) {
    await prisma.review.create({
      data: {
        productId: p.id,
        userId: jane.id,
        rating: 5,
        title: 'Absolutely love it!',
        body: 'This has become a staple in my routine. Beautiful quality and fast delivery.',
        status: 'APPROVED',
      },
    });
    const agg = await prisma.review.aggregate({
      where: { productId: p.id, status: 'APPROVED' },
      _avg: { rating: true },
      _count: { _all: true },
    });
    await prisma.product.update({
      where: { id: p.id },
      data: { ratingAverage: agg._avg.rating ?? 0, ratingCount: agg._count._all },
    });
  }
  console.log('  ✓ Sample reviews');

  console.log('✅ Seed complete.');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
