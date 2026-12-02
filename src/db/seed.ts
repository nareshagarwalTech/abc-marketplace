import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type { Grade } from "@/domain/pricing";
import { seedDemoData } from "./demo-data";
import * as schema from "./schema";
import { devices, gradeMultipliers, listings } from "./schema";

type AnyDb = PgDatabase<PgQueryResultHKT, typeof schema>;

/** Synthetic catalogue. Prices are illustrative, not market data. */
export const SEED_DEVICES = [
  { brand: "Apple", model: "iPhone 13", storageGb: 128, basePriceCents: 21000 },
  { brand: "Apple", model: "iPhone 13", storageGb: 256, basePriceCents: 24000 },
  { brand: "Apple", model: "iPhone 14", storageGb: 128, basePriceCents: 29000 },
  { brand: "Apple", model: "iPhone 14", storageGb: 256, basePriceCents: 33000 },
  { brand: "Apple", model: "iPhone 15", storageGb: 128, basePriceCents: 41000 },
  { brand: "Apple", model: "iPhone 15", storageGb: 256, basePriceCents: 46000 },
  { brand: "Samsung", model: "Galaxy S22", storageGb: 128, basePriceCents: 16000 },
  { brand: "Samsung", model: "Galaxy S23", storageGb: 128, basePriceCents: 24000 },
  { brand: "Samsung", model: "Galaxy S23", storageGb: 256, basePriceCents: 27000 },
  { brand: "Google", model: "Pixel 7", storageGb: 128, basePriceCents: 13000 },
  { brand: "Google", model: "Pixel 8", storageGb: 128, basePriceCents: 22000 },
  { brand: "Google", model: "Pixel 8", storageGb: 256, basePriceCents: 25000 },
] as const;

export const SEED_MULTIPLIERS: Record<Grade, number> = { A: 10_000, B: 8_000, C: 5_500, D: 2_000 };

/** Lots without an explicit `listedHoursAgo` are older than the 48h "New" window. */
const DEFAULT_LISTED_HOURS_AGO = 120;

/**
 * `listedHoursAgo` is relative to seeding time so the "New" badge (48h window) has both recent and older lots.
 * Values stay well away from the 48h boundary, which is covered by unit tests with a fixed clock.
 */
const SEED_LISTINGS: Array<{
  device: number;
  grade: Grade;
  quantity: number;
  unitPriceCents: number;
  listedHoursAgo?: number;
  status?: "open" | "sold" | "withdrawn";
}> = [
  { device: 0, grade: "A", quantity: 40, unitPriceCents: 26500, listedHoursAgo: 2 },
  { device: 0, grade: "B", quantity: 120, unitPriceCents: 21900 },
  { device: 2, grade: "A", quantity: 25, unitPriceCents: 35500, listedHoursAgo: 240 },
  { device: 2, grade: "C", quantity: 60, unitPriceCents: 19900 },
  { device: 4, grade: "A", quantity: 15, unitPriceCents: 49900, listedHoursAgo: 40 },
  { device: 5, grade: "B", quantity: 30, unitPriceCents: 44900 },
  { device: 6, grade: "B", quantity: 80, unitPriceCents: 15900 },
  { device: 7, grade: "A", quantity: 35, unitPriceCents: 29900 },
  { device: 8, grade: "D", quantity: 200, unitPriceCents: 6900 },
  { device: 9, grade: "C", quantity: 90, unitPriceCents: 8900 },
  { device: 10, grade: "A", quantity: 20, unitPriceCents: 27900 },
  { device: 11, grade: "B", quantity: 45, unitPriceCents: 24900, listedHoursAgo: 5 },
  // Recent but not open: never shown, so never badged.
  { device: 3, grade: "A", quantity: 10, unitPriceCents: 39900, listedHoursAgo: 1, status: "sold" },
  { device: 1, grade: "B", quantity: 12, unitPriceCents: 25900, listedHoursAgo: 3, status: "withdrawn" },
];

/** Idempotent: the base catalogue only when it is empty, then the demo business once (see demo-data.ts). */
export async function seed(db: AnyDb): Promise<void> {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(devices);
  if (count === 0) await seedBase(db);
  await seedDemoData(db);
}

async function seedBase(db: AnyDb): Promise<void> {
  await db
    .insert(gradeMultipliers)
    .values(
      Object.entries(SEED_MULTIPLIERS).map(([grade, multiplierBps]) => ({ grade: grade as Grade, multiplierBps })),
    )
    .onConflictDoNothing();

  const inserted = await db
    .insert(devices)
    .values([...SEED_DEVICES])
    .returning({ id: devices.id });

  await db.insert(listings).values(
    SEED_LISTINGS.map((l) => ({
      deviceId: inserted[l.device].id,
      grade: l.grade,
      quantity: l.quantity,
      unitPriceCents: l.unitPriceCents,
      status: l.status,
      createdAt: new Date(Date.now() - (l.listedHoursAgo ?? DEFAULT_LISTED_HOURS_AGO) * 3_600_000),
    })),
  );
}
