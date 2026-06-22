import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    // Isolated SQLite database + deterministic secrets for the test run
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'file:./test-bbw.db',
      JWT_SECRET: 'test-jwt-secret',
      SESSION_SECRET: 'test-session-secret',
      BCRYPT_ROUNDS: '4',
      PAYMENT_PROVIDER: 'stub',
    },
    globalSetup: ['./tests/globalSetup.ts'],
    setupFiles: ['./tests/setup.ts'],
    // Shared DB file → run files serially to avoid cross-test interference
    fileParallelism: false,
    pool: 'forks',
    testTimeout: 20000,
    hookTimeout: 60000,
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reportsDirectory: './coverage',
      include: ['src/**/*.ts'],
      exclude: ['src/index.ts', 'src/types/**'],
    },
  },
});
