/**
 * Applies drizzle/ migrations to the database in DATABASE_URL (Neon).
 * Runs in the Vercel build (see vercel.json). PGlite databases migrate themselves on start.
 */
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log("DATABASE_URL not set; skipping migrations (embedded database migrates on start).");
    return;
  }
  await migrate(drizzle({ client: neon(url) }), { migrationsFolder: "drizzle" });
  console.log("Migrations applied.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
