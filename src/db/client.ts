import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { getEnv } from "@/lib/env";
import * as schema from "./schema";
import { seed } from "./seed";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");

const globalForDb = globalThis as unknown as { abcDb?: Promise<Db> };

/** Shared database handle. Neon when DATABASE_URL is set, embedded PGlite otherwise. */
export function getDb(): Promise<Db> {
  globalForDb.abcDb ??= createDb();
  return globalForDb.abcDb;
}

async function createDb(): Promise<Db> {
  const { DATABASE_URL, PGLITE_DIR } = getEnv();
  if (DATABASE_URL) {
    const { neon } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-http");
    // Migrations and seed for Neon run at deploy time: `npm run db:migrate && npm run db:seed`.
    return drizzle({ client: neon(DATABASE_URL), schema }) as unknown as Db;
  }
  return createPgliteDb(PGLITE_DIR ?? "memory://");
}

/** Embedded Postgres, migrated and seeded. Used for local dev, unit tests and e2e. */
export async function createPgliteDb(dataDir = "memory://"): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const db = drizzle({ client: new PGlite(dataDir), schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  const typed = db as unknown as Db;
  await seed(typed);
  return typed;
}
