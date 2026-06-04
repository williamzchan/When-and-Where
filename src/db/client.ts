import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

// ─── Turso client ─────────────────────────────────────────────────────────────
// TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are set in .env.local for dev
// and in Vercel environment variables for production.
//
// In development without a real Turso database, set:
//   TURSO_DATABASE_URL=file:./local.db
//   TURSO_AUTH_TOKEN=   (empty string — not needed for local file)
//
// This gives you a local SQLite file that behaves identically to Turso.

if (!process.env.TURSO_DATABASE_URL) {
  throw new Error('TURSO_DATABASE_URL environment variable is not set.');
}

const client = createClient({
  url:       process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN ?? undefined,
});

// ─── Drizzle instance ─────────────────────────────────────────────────────────
// Exported as `db` — used directly in queries.ts and route handlers.
// No wrapper, no abstraction — just the db handle.

export const db = drizzle(client, { schema });
