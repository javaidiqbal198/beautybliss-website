// Per-worker setup: ensure test env is in place before the app/prisma import.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.DATABASE_URL ?? 'file:./test-bbw.db';
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-jwt-secret';
process.env.SESSION_SECRET = process.env.SESSION_SECRET ?? 'test-session-secret';
