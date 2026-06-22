import dotenv from 'dotenv';

dotenv.config();

/**
 * Centralised, validated environment configuration.
 * Importing this module guarantees required values are present (or sensibly defaulted).
 */
function int(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function bool(value: string | undefined, fallback = false): boolean {
  if (value === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: int(process.env.PORT, 3000),
  appName: process.env.APP_NAME ?? 'BeautyBliss',
  appUrl: process.env.APP_URL ?? 'http://localhost:3000',

  databaseUrl: process.env.DATABASE_URL ?? 'file:./dev.db',

  jwtSecret: process.env.JWT_SECRET ?? 'dev-insecure-jwt-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  sessionSecret: process.env.SESSION_SECRET ?? 'dev-insecure-session-secret-change-me',
  bcryptRounds: int(process.env.BCRYPT_ROUNDS, 10),

  smtp: {
    host: process.env.SMTP_HOST ?? '',
    port: int(process.env.SMTP_PORT, 587),
    secure: bool(process.env.SMTP_SECURE, false),
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
    from: process.env.MAIL_FROM ?? 'BeautyBliss <no-reply@beautybliss.test>',
  },

  payment: {
    provider: process.env.PAYMENT_PROVIDER ?? 'stub',
    stripeSecretKey: process.env.STRIPE_SECRET_KEY ?? '',
    stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY ?? '',
  },

  rateLimit: {
    windowMs: int(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    max: int(process.env.RATE_LIMIT_MAX, 300),
  },

  logLevel: process.env.LOG_LEVEL ?? 'info',

  admin: {
    email: process.env.ADMIN_EMAIL ?? 'admin@beautybliss.test',
    password: process.env.ADMIN_PASSWORD ?? 'Admin@12345',
  },
};

export type Env = typeof env;
