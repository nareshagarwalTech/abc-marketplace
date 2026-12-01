import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db/client";

/** Liveness + database check, used by uptime monitoring and the e2e suite. */
export async function GET() {
  await connection();
  try {
    const db = await getDb();
    await db.execute(sql`select 1`);
    return Response.json({ status: "ok" });
  } catch (error) {
    console.error(JSON.stringify({ level: "error", context: "health", message: String(error) }));
    return Response.json({ status: "error" }, { status: 503 });
  }
}
