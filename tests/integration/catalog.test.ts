import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';

const app = createApp();

describe('Catalog API', () => {
  it('lists active products with pagination metadata', async () => {
    const res = await request(app).get('/api/catalog/products');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.pagination).toHaveProperty('totalPages');
  });

  it('filters by search term', async () => {
    const res = await request(app).get('/api/catalog/products?q=serum');
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items.some((p: { name: string }) => /serum/i.test(p.name))).toBe(true);
  });

  it('filters by category slug', async () => {
    const res = await request(app).get('/api/catalog/products?category=skincare');
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
  });

  it('sorts by price ascending', async () => {
    const res = await request(app).get('/api/catalog/products?sort=price_asc');
    const prices = res.body.items.map((p: { price: number }) => p.price);
    const sorted = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(sorted);
  });

  it('returns a product by slug', async () => {
    const res = await request(app).get('/api/catalog/products/test-serum');
    expect(res.status).toBe(200);
    expect(res.body.data.slug).toBe('test-serum');
    expect(res.body.data.images.length).toBeGreaterThanOrEqual(1);
  });

  it('404s an unknown product', async () => {
    const res = await request(app).get('/api/catalog/products/does-not-exist');
    expect(res.status).toBe(404);
  });

  it('lists categories', async () => {
    const res = await request(app).get('/api/catalog/categories');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });
});
