/**
 * Database client factory.
 *
 * The client is created on first use (not at import time), so pages that do
 * not touch the database can build and render without `DATABASE_URL` set.
 * Neon's HTTP driver opens no connection until a query runs.
 */
import { neon } from '@neondatabase/serverless';
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema';
import { requireEnv } from '@/lib/env';

/** Typed Drizzle database handle including all schema tables. */
export type Database = NeonHttpDatabase<typeof schema>;

let cached: Database | undefined;

/**
 * Returns the shared database handle, creating it on first call.
 *
 * @throws Error if `DATABASE_URL` is missing or still a placeholder
 */
export function getDb(): Database {
  if (!cached) {
    cached = drizzle(neon(requireEnv('DATABASE_URL')), { schema });
  }
  return cached;
}
