/**
 * Drizzle Kit configuration. `generate` needs no database connection; `migrate`
 * reads DATABASE_URL (set it in the shell or .env before running).
 */
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
});
