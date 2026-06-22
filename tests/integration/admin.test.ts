import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { TEST_ADMIN } from '../helpers/seed';

const app = createApp();

let adminToken: string;
let customerToken: string;

beforeAll(async () => {
  const admin = await request(app)
    .post('/api/auth/login')
    .send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password });
  adminToken = admin.body.data.token;

  const email = `cust_${Math.floor(Math.random() * 1e9)}@test.local`;
  const cust = await request(app).post('/api/auth/register').send({
    firstName: 'C',
    lastName: 'U',
    email,
    password: 'Password1',
    confirmPassword: 'Password1',
  });
  customerToken = cust.body.data.token;
});

describe('Admin authorization', () => {
  it('redirects anonymous users away from the admin dashboard', async () => {
    const res = await request(app).get('/admin');
    // No auth → redirected to login (302)
    expect([301, 302]).toContain(res.status);
    expect(res.headers.location).toContain('/login');
  });

  it('forbids authenticated customers (403)', async () => {
    const res = await request(app)
      .get('/admin')
      .set('Authorization', `Bearer ${customerToken}`)
      .set('Accept', 'application/json');
    expect(res.status).toBe(403);
  });

  it('allows an admin to load the dashboard', async () => {
    const res = await request(app).get('/admin').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.text).toContain('Dashboard');
  });

  it('lets an admin view product and order management pages', async () => {
    for (const path of ['/admin/products', '/admin/orders', '/admin/customers', '/admin/discounts']) {
      const res = await request(app).get(path).set('Authorization', `Bearer ${adminToken}`);
      expect(res.status, `${path} should render`).toBe(200);
    }
  });
});
