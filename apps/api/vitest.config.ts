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
          env: {
            DATABASE_URL: process.env.TEST_DATABASE_URL ?? '',
            CHAOS_FAILURE_RATE: '0',
            CHAOS_MAX_DELAY_MS: '0',
          },
          fileParallelism: false,
        },
      },
    ],
  },
});
