import { existsSync } from 'node:fs';

import { defineConfig } from 'vitest/config';

if (existsSync('../../.env')) process.loadEnvFile('../../.env');

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          globals: true,
          include: ['src/**/*.spec.ts'],
        },
      },
      {
        test: {
          name: 'e2e',
          globals: true,
          include: ['test/**/*.e2e-spec.ts'],
          globalSetup: ['test/global-setup.ts'],
          // Tests delete rows, so they only ever see the test database.
          env: {
            DATABASE_URL: process.env.TEST_DATABASE_URL ?? '',
            // Random failures would make the tests random too.
            CHAOS_FAILURE_RATE: '0',
            CHAOS_MAX_DELAY_MS: '0',
          },
          // The files share that database.
          fileParallelism: false,
        },
      },
    ],
  },
});
