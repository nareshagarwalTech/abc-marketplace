/** Seeds the synthetic catalogue into DATABASE_URL if it is empty. Idempotent. */
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import type { Db } from "../src/db/client";
import * as schema from "../src/db/schema";
import { seed } from "../src/db/seed";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log("DATABASE_URL not set; skipping seed (embedded database seeds on start).");
    return;
  }
  await seed(drizzle({ client: neon(url), schema }) as unknown as Db);
  console.log("Seed complete.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
