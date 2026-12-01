import { eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { seedDemoData } from "@/db/demo-data";
import { listingEnquiries, listings, quotes } from "@/db/schema";
import { createTestDb } from "@/test/db";
import { getDashboardMetrics } from "./dashboard";

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});

const count = sql<number>`count(*)::int`;

describe("demo data", () => {
  it("creates 90 days of quotes with a believable lifecycle", async () => {
    const [{ n }] = await db.select({ n: count }).from(quotes);
    expect(n).toBeGreaterThanOrEqual(600);
    const statuses = await db.select({ status: quotes.status, n: count }).from(quotes).groupBy(quotes.status);
    const by = Object.fromEntries(statuses.map((s) => [s.status, s.n]));
    expect(by.quoted).toBeGreaterThan(by.paid);
    expect(by.paid).toBeGreaterThan(0);
    // Every accepted trade-in has a synthetic email on the reserved domain.
    const [{ bad }] = await db
      .select({ bad: count })
      .from(quotes)
      .where(
        sql`${quotes.status} <> 'quoted' and (${quotes.customerEmail} is null or ${quotes.customerEmail} not like '%@example.com')`,
      );
    expect(bad).toBe(0);
  });

  it("is idempotent: running it again adds nothing", async () => {
    const before = await db.select({ n: count }).from(quotes);
    await seedDemoData(db);
    const after = await db.select({ n: count }).from(quotes);
    expect(after[0].n).toBe(before[0].n);
  });

  it("keeps exactly one open Samsung grade B lot (an e2e test relies on it)", async () => {
    const rows = await db.execute(
      sql`select count(*)::int as n from listings l join devices d on d.id = l.device_id where d.brand = 'Samsung' and l.grade = 'B' and l.status = 'open'`,
    );
    expect((rows as unknown as { rows: Array<{ n: number }> }).rows[0].n).toBe(1);
  });

  it("adds wholesale lots and buyer enquiries", async () => {
    const [{ n: lots }] = await db.select({ n: count }).from(listings);
    const [{ n: enquiries }] = await db
      .select({ n: count })
      .from(listingEnquiries)
      .where(eq(listingEnquiries.status, "new"));
    expect(lots).toBeGreaterThanOrEqual(40);
    expect(enquiries).toBeGreaterThan(0);
  });
});

describe("dashboard metrics", () => {
  it("returns consistent figures", async () => {
    const m = await getDashboardMetrics(db);
    expect(m.quotesLast7).toBeGreaterThan(0);
    expect(m.acceptanceRate30).toBeGreaterThan(0);
    expect(m.acceptanceRate30).toBeLessThanOrEqual(1);
    expect(m.dailyQuotes).toHaveLength(30);
    expect(m.dailyQuotes.reduce((s, d) => s + d.count, 0)).toBeGreaterThan(m.quotesLast7);
    expect(m.openLots).toBeGreaterThan(0);
    expect(m.stockValueCents).toBeGreaterThan(0);
    expect(m.topDevices.length).toBeGreaterThan(0);
    if (m.paidOut30Cents > 0) expect(m.averagePayout30Cents).toBeGreaterThan(0);
  });
});
