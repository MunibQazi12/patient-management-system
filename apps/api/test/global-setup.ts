import { execFileSync } from 'node:child_process';

/** Creates the test database if needed and brings it up to date. */
export default function setup(): void {
  const { DATABASE_URL, TEST_DATABASE_URL } = process.env;
  if (!TEST_DATABASE_URL || TEST_DATABASE_URL === DATABASE_URL) {
    throw new Error(
      'Set TEST_DATABASE_URL to a separate database: these tests delete rows',
    );
  }
  execFileSync('prisma', ['migrate', 'deploy'], {
    stdio: 'pipe',
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
  });
}
