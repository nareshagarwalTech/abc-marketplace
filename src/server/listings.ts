import { and, asc, eq, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { devices, listings } from "@/db/schema";
import { toCsv } from "@/domain/csv";
import { GRADES } from "@/domain/pricing";

export const listingFilters = z.object({
  brand: z.string().trim().min(1).max(50).optional().catch(undefined),
  grade: z.enum(GRADES).optional().catch(undefined),
});
export type ListingFilters = z.infer<typeof listingFilters>;

const NEW_LISTING_WINDOW_MS = 48 * 60 * 60 * 1000;

/**
 * A lot is "new" when it was listed within the last 48 hours, inclusive.
 * Missing, invalid or future timestamps are never new.
 * Rule: kb/domain/wholesale-listings.md
 */
export function isNewListing(listedAt: Date | null | undefined, now: Date = new Date()): boolean {
  if (!listedAt) return false;
  const ageMs = now.getTime() - listedAt.getTime();
  return Number.isFinite(ageMs) && ageMs >= 0 && ageMs <= NEW_LISTING_WINDOW_MS;
}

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

const CSV_HEADER = ["Brand", "Model", "Storage (GB)", "Grade", "Quantity", "Unit price (USD)"];

/** The open lots matching the filters, as CSV text. Same query as the wholesale page, so the file matches the screen. */
export async function buildOpenListingsCsv(db: Db, filters: ListingFilters = {}): Promise<string> {
  const rows = await searchOpenListings(db, filters);
  return toCsv(
    CSV_HEADER,
    rows.map(({ listing, device }) => [
      device.brand,
      device.model,
      String(device.storageGb),
      listing.grade,
      String(listing.quantity),
      (listing.unitPriceCents / 100).toFixed(2),
    ]),
  );
}

export async function listBrands(db: Db): Promise<string[]> {
  const rows = await db.selectDistinct({ brand: devices.brand }).from(devices).orderBy(asc(devices.brand));
  return rows.map((r) => r.brand);
}
