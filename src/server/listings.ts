import { and, asc, eq, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { devices, listings } from "@/db/schema";
import { GRADES } from "@/domain/pricing";

export const listingFilters = z.object({
  brand: z.string().trim().min(1).max(50).optional().catch(undefined),
  grade: z.enum(GRADES).optional().catch(undefined),
});
export type ListingFilters = z.infer<typeof listingFilters>;

/** Open wholesale lots, cheapest first within each model. */
export async function searchOpenListings(db: Db, filters: ListingFilters = {}) {
  const { brand, grade } = listingFilters.parse(filters);
  const where: SQL[] = [eq(listings.status, "open")];
  if (brand) where.push(eq(devices.brand, brand));
  if (grade) where.push(eq(listings.grade, grade));

  return db
    .select({ listing: listings, device: devices })
    .from(listings)
    .innerJoin(devices, eq(listings.deviceId, devices.id))
    .where(and(...where))
    .orderBy(asc(devices.brand), asc(devices.model), asc(listings.unitPriceCents));
}

export async function listBrands(db: Db): Promise<string[]> {
  const rows = await db.selectDistinct({ brand: devices.brand }).from(devices).orderBy(asc(devices.brand));
  return rows.map((r) => r.brand);
}
