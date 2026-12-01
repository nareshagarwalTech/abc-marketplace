import { asc, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { devices, gradeMultipliers } from "@/db/schema";
import type { Grade } from "@/domain/pricing";

export async function listActiveDevices(db: Db) {
  return db
    .select()
    .from(devices)
    .where(eq(devices.active, true))
    .orderBy(asc(devices.brand), asc(devices.model), asc(devices.storageGb));
}

export async function listAllDevices(db: Db) {
  return db.select().from(devices).orderBy(asc(devices.brand), asc(devices.model), asc(devices.storageGb));
}

export async function getGradeMultipliers(db: Db): Promise<Record<Grade, number>> {
  const rows = await db.select().from(gradeMultipliers);
  const result = {} as Record<Grade, number>;
  for (const row of rows) result[row.grade] = row.multiplierBps;
  return result;
}

/** Every grade's multiplier with when it was last changed (kb/features/admin-pricing.md). */
export async function listGradeMultiplierRows(db: Db) {
  return db
    .select({
      grade: gradeMultipliers.grade,
      multiplierBps: gradeMultipliers.multiplierBps,
      updatedAt: gradeMultipliers.updatedAt,
    })
    .from(gradeMultipliers);
}

export function deviceLabel(d: { brand: string; model: string; storageGb: number }): string {
  return `${d.brand} ${d.model} ${d.storageGb}GB`;
}
