import path from 'node:path';

import type { Config } from 'drizzle-kit';

import { loadEnvironment } from './src/config/loadEnvironment';

// drizzle-kit only runs through the backend workspace scripts, and it may load this file as
// CommonJS, where import.meta.url does not exist.
loadEnvironment(path.resolve(process.cwd(), '../..'));

export default {
  schema: '../database/src/schema/schema.ts',
  out: '../../supabase/migrations',
  dialect: 'postgresql',
  migrations: { prefix: 'supabase' },
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
  strict: true,
  verbose: true,
  breakpoints: true,
} satisfies Config;
