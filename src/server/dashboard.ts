import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { devices, listingEnquiries, listings, quotes } from "@/db/schema";

const DAY = 24 * 60 * 60 * 1000;

export type DashboardMetrics = {
  quotesLast7: number;
  quotesPrev7: number;
  acceptanceRate30: number; // 0..1, quotes created 30 days ago or more recently that were accepted
  paidOut30Cents: number;
  averagePayout30Cents: number;
  regradeRate30: number; // 0..1, of trade-ins graded in the last 30 days
  pipeline: { accepted: number; received: number; graded: number };
  openLots: number;
  stockValueCents: number;
  newEnquiries: number;
  dailyQuotes: Array<{ day: string; count: number }>; // last 30 days, oldest first
  topDevices: Array<{ label: string; count: number }>;
  needsAttention: { receivedNotGraded: number; gradedNotPaid: number };
};

/** Numbers for the staff dashboard. One query per figure, so each is easy to read and test. */
export async function getDashboardMetrics(db: Db, now: Date = new Date()): Promise<DashboardMetrics> {
  const since7 = new Date(now.getTime() - 7 * DAY);
  const since14 = new Date(now.getTime() - 14 * DAY);
  const since30 = new Date(now.getTime() - 30 * DAY);
  const count = sql<number>`count(*)::int`;

  const [
    [last7],
    [prev7],
    [created30],
    [accepted30],
    [paid30],
    [graded30],
    pipelineRows,
    [lots],
    [enquiries],
    daily,
    top,
    [stuckReceived],
    [stuckGraded],
  ] = await Promise.all([
    db.select({ n: count }).from(quotes).where(gte(quotes.createdAt, since7)),
    db
      .select({ n: count })
      .from(quotes)
      .where(and(gte(quotes.createdAt, since14), lt(quotes.createdAt, since7))),
    db.select({ n: count }).from(quotes).where(gte(quotes.createdAt, since30)),
    db
      .select({ n: count })
      .from(quotes)
      .where(and(gte(quotes.createdAt, since30), sql`${quotes.status} <> 'quoted'`)),
    db
      .select({ n: count, total: sql<number>`coalesce(sum(${quotes.finalPriceCents}), 0)::int` })
      .from(quotes)
      .where(and(eq(quotes.status, "paid"), gte(quotes.paidAt, since30))),
    db
      .select({ n: count, regraded: sql<number>`count(*) filter (where ${quotes.finalGrade} <> ${quotes.grade})::int` })
      .from(quotes)
      .where(gte(quotes.gradedAt, since30)),
    db
      .select({ status: quotes.status, n: count })
      .from(quotes)
      .where(inArray(quotes.status, ["accepted", "received", "graded"]))
      .groupBy(quotes.status),
    db
      .select({
        n: count,
        value: sql<number>`coalesce(sum(${listings.quantity} * ${listings.unitPriceCents}), 0)::bigint`,
      })
      .from(listings)
      .where(eq(listings.status, "open")),
    db.select({ n: count }).from(listingEnquiries).where(eq(listingEnquiries.status, "new")),
    db
      .select({ day: sql<string>`to_char(date_trunc('day', ${quotes.createdAt}), 'YYYY-MM-DD')`, n: count })
      .from(quotes)
      .where(gte(quotes.createdAt, since30))
      .groupBy(sql`1`)
      .orderBy(sql`1`),
    db
      .select({ brand: devices.brand, model: devices.model, storageGb: devices.storageGb, n: count })
      .from(quotes)
      .innerJoin(devices, eq(quotes.deviceId, devices.id))
      .where(gte(quotes.createdAt, since30))
      .groupBy(devices.brand, devices.model, devices.storageGb)
      .orderBy(desc(count))
      .limit(5),
    db
      .select({ n: count })
      .from(quotes)
      .where(and(eq(quotes.status, "received"), lt(quotes.receivedAt, new Date(now.getTime() - 2 * DAY)))),
    db
      .select({ n: count })
      .from(quotes)
      .where(and(eq(quotes.status, "graded"), lt(quotes.gradedAt, new Date(now.getTime() - 2 * DAY)))),
  ]);

  const byDay = new Map(daily.map((d) => [d.day, d.n]));
  const dailyQuotes = Array.from({ length: 30 }, (_, i) => {
    const day = new Date(now.getTime() - (29 - i) * DAY).toISOString().slice(0, 10);
    return { day, count: byDay.get(day) ?? 0 };
  });
  const pipeline = { accepted: 0, received: 0, graded: 0 };
  for (const row of pipelineRows) pipeline[row.status as keyof typeof pipeline] = row.n;

  return {
    quotesLast7: last7.n,
    quotesPrev7: prev7.n,
    acceptanceRate30: created30.n ? accepted30.n / created30.n : 0,
    paidOut30Cents: paid30.total,
    averagePayout30Cents: paid30.n ? Math.round(paid30.total / paid30.n) : 0,
    regradeRate30: graded30.n ? graded30.regraded / graded30.n : 0,
    pipeline,
    openLots: lots.n,
    stockValueCents: Number(lots.value),
    newEnquiries: enquiries.n,
    dailyQuotes,
    topDevices: top.map((t) => ({ label: `${t.brand} ${t.model} ${t.storageGb}GB`, count: t.n })),
    needsAttention: { receivedNotGraded: stuckReceived.n, gradedNotPaid: stuckGraded.n },
  };
}
