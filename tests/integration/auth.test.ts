import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';

const app = createApp();

function uniqueEmail() {
  return `user_${Math.floor(Math.random() * 1e9)}@test.local`;
}

describe('Auth API', () => {
  it('registers a new customer and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: uniqueEmail(),
      password: 'Password1',
      confirmPassword: 'Password1',
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe('CUSTOMER');
  });

  it('rejects mismatched passwords with a validation error', async () => {
    const res = await request(app).post('/api/auth/register').send({
      firstName: 'A',
      lastName: 'B',
      email: uniqueEmail(),
      password: 'Password1',
      confirmPassword: 'Different1',
    });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a weak password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      firstName: 'A',
      lastName: 'B',
      email: uniqueEmail(),
      password: 'short',
      confirmPassword: 'short',
    });
    expect(res.status).toBe(422);
  });

  it('prevents duplicate registrations', async () => {
    const email = uniqueEmail();
    const payload = {
      firstName: 'A',
      lastName: 'B',
      email,
      password: 'Password1',
      confirmPassword: 'Password1',
    };
    await request(app).post('/api/auth/register').send(payload);
    const res = await request(app).post('/api/auth/register').send(payload);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('logs in with valid credentials and rejects bad ones', async () => {
    const email = uniqueEmail();
    await request(app).post('/api/auth/register').send({
      firstName: 'A',
      lastName: 'B',
      email,
      password: 'Password1',
      confirmPassword: 'Password1',
    });

    const ok = await request(app).post('/api/auth/login').send({ email, password: 'Password1' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toBeTruthy();

    const bad = await request(app).post('/api/auth/login').send({ email, password: 'wrong' });
    expect(bad.status).toBe(401);
  });

  it('blocks protected endpoints without a token', async () => {
    const res = await request(app).get('/api/account/profile');
    expect(res.status).toBe(401);
  });
});
