import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';

const app = createApp();

let token: string;
let serumId: string;
let creamId: string;

async function authHeader() {
  return { Authorization: `Bearer ${token}` };
}

beforeAll(async () => {
  const email = `shopper_${Math.floor(Math.random() * 1e9)}@test.local`;
  const reg = await request(app).post('/api/auth/register').send({
    firstName: 'Shop',
    lastName: 'Per',
    email,
    password: 'Password1',
    confirmPassword: 'Password1',
  });
  token = reg.body.data.token;
  const serum = await prisma.product.findUniqueOrThrow({ where: { slug: 'test-serum' } });
  const cream = await prisma.product.findUniqueOrThrow({ where: { slug: 'test-cream' } });
  serumId = serum.id;
  creamId = cream.id;
});

describe('Shopping → checkout flow (API)', () => {
  it('adds items to the cart and computes totals', async () => {
    await request(app)
      .post('/api/cart/add')
      .set(await authHeader())
      .send({ productId: serumId, quantity: 2 });

    const res = await request(app)
      .get('/api/cart')
      .set(await authHeader());

    expect(res.status).toBe(200);
    expect(res.body.data.cart.items.length).toBe(1);
    // 2 × £20 = £40 subtotal
    expect(res.body.data.totals.subtotal).toBe(4000);
    expect(res.body.data.totals.taxAmount).toBe(800);
  });

  it('enforces stock limits', async () => {
    const res = await request(app)
      .post('/api/cart/add')
      .set(await authHeader())
      .send({ productId: creamId, quantity: 999 });
    expect(res.status).toBe(400);
  });

  it('manages the wishlist', async () => {
    await request(app)
      .post('/api/wishlist')
      .set(await authHeader())
      .send({ productId: creamId });
    const list = await request(app)
      .get('/api/wishlist')
      .set(await authHeader());
    expect(list.body.data.length).toBe(1);
  });

  it('completes checkout, creates a paid order and decrements stock', async () => {
    const before = await prisma.product.findUniqueOrThrow({ where: { id: serumId } });

    const res = await request(app)
      .post('/api/orders/checkout')
      .set(await authHeader())
      .send({
        fullName: 'Shop Per',
        line1: '1 Test St',
        city: 'London',
        postalCode: 'E1 6AN',
        country: 'United Kingdom',
        cardNumber: '4242424242424242',
        cardName: 'Shop Per',
        cardExpiry: '12/30',
        cardCvc: '123',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('PAID');
    expect(res.body.data.orderNumber).toMatch(/^BB-/);

    const after = await prisma.product.findUniqueOrThrow({ where: { id: serumId } });
    expect(after.stock).toBe(before.stock - 2);

    const payment = await prisma.payment.findUnique({ where: { orderId: res.body.data.id } });
    expect(payment?.status).toBe('PAID');
  });

  it('shows the order in the customer history', async () => {
    const res = await request(app)
      .get('/api/account/orders')
      .set(await authHeader());
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('declines the test decline card and rolls back', async () => {
    await request(app)
      .post('/api/cart/add')
      .set(await authHeader())
      .send({ productId: creamId, quantity: 1 });

    const res = await request(app)
      .post('/api/orders/checkout')
      .set(await authHeader())
      .send({
        fullName: 'Shop Per',
        line1: '1 Test St',
        city: 'London',
        postalCode: 'E1 6AN',
        country: 'United Kingdom',
        cardNumber: '4000000000000002',
        cardName: 'Shop Per',
        cardExpiry: '12/30',
        cardCvc: '123',
      });

    expect(res.status).toBe(402);
    expect(res.body.error.code).toBe('PAYMENT_FAILED');
  });

  it('allows reviewing a purchased product but not an unpurchased one', async () => {
    const ok = await request(app)
      .post('/api/reviews')
      .set(await authHeader())
      .send({ productId: serumId, rating: 5, body: 'Wonderful product, highly recommend!' });
    expect(ok.status).toBe(201);

    // Cream was never successfully purchased (the decline rolled back)
    const blocked = await request(app)
      .post('/api/reviews')
      .set(await authHeader())
      .send({ productId: creamId, rating: 4, body: 'Trying to review without buying.' });
    expect(blocked.status).toBe(400);
  });
});
