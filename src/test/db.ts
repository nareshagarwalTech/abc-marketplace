import { createPgliteDb, type Db } from "@/db/client";

/** A fresh, migrated and seeded in-memory database for one test file. */
export function createTestDb(): Promise<Db> {
  return createPgliteDb("memory://");
}
