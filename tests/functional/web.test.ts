import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';

const app = createApp();

describe('Storefront web pages (server-rendered)', () => {
  it('renders the home page with the brand name', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/html/);
    expect(res.text).toContain('BeautyBliss');
  });

  it('renders the product listing page', async () => {
    const res = await request(app).get('/products');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Test Serum');
  });

  it('renders a product detail page with structured data', async () => {
    const res = await request(app).get('/products/test-serum');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Test Serum');
    expect(res.text).toContain('application/ld+json');
  });

  it('renders the categories page', async () => {
    const res = await request(app).get('/categories');
    expect(res.status).toBe(200);
  });

  it('renders sign-in and registration pages', async () => {
    expect((await request(app).get('/login')).status).toBe(200);
    expect((await request(app).get('/register')).status).toBe(200);
  });

  it('serves a 404 page for unknown routes', async () => {
    const res = await request(app).get('/this-page-does-not-exist');
    expect(res.status).toBe(404);
  });

  it('exposes robots.txt', async () => {
    const res = await request(app).get('/robots.txt');
    expect(res.status).toBe(200);
    expect(res.text).toContain('User-agent');
  });

  it('protects cart behind authentication (redirect to login)', async () => {
    const res = await request(app).get('/cart');
    expect([301, 302]).toContain(res.status);
    expect(res.headers.location).toContain('/login');
  });
});

describe('CSRF protection', () => {
  it('rejects a state-changing web form POST without a CSRF token', async () => {
    const res = await request(app)
      .post('/login')
      .type('form')
      .send({ email: 'a@b.com', password: 'x' });
    expect(res.status).toBe(403);
  });
});
