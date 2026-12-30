import { existsSync } from 'node:fs';

import { defineConfig } from 'prisma/config';

// Variables already set (CI, tests) win over the file.
if (existsSync('../../.env')) process.loadEnvFile('../../.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  // Left empty when unset so `prisma generate` works without a database.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
