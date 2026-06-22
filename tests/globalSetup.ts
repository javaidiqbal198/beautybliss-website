import { execSync } from 'child_process';

const DB_URL = 'file:./test-bbw.db';

/**
 * Provisions a fresh SQLite database for the test run by force-resetting the
 * schema, then seeds a deterministic baseline (admin + catalog) used by the
 * integration & functional suites.
 */
export default async function setup() {
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = DB_URL;

  execSync('npx prisma db push --force-reset --skip-generate --accept-data-loss', {
    stdio: 'ignore',
    env: { ...process.env, DATABASE_URL: DB_URL },
  });

  const { seedTestData } = await import('./helpers/seed');
  await seedTestData();
}
