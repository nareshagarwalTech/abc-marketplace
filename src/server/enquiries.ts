import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { devices, listingEnquiries, listings } from "@/db/schema";
import { DomainError } from "@/lib/errors";

/** Wholesale buyers can't check out online; they enquire and Wholesale Sales follows up (kb/domain/wholesale-listings.md). */

export const enquiryInput = z.object({
  company: z.string().trim().min(2, { error: "Enter your company name." }).max(120),
  email: z.email({ error: "Enter a work email address." }).max(200),
  quantity: z.coerce.number({ error: "Enter how many units." }).int().positive({ error: "Enter how many units." }),
  message: z.string().trim().max(1000).optional(),
});

export async function createEnquiry(db: Db, listingId: number, input: z.input<typeof enquiryInput>) {
  const data = enquiryInput.parse(input);
  const [lot] = await db.select().from(listings).where(eq(listings.id, listingId));
  if (!lot || lot.status !== "open") throw new DomainError("LOT_NOT_OPEN", "This lot is no longer available.");
  if (data.quantity > lot.quantity) {
    throw new DomainError("TOO_MANY", `This lot has ${lot.quantity} units; ask for ${lot.quantity} or fewer.`);
  }
  const [row] = await db
    .insert(listingEnquiries)
    .values({
      listingId,
      company: data.company,
      email: data.email.toLowerCase(),
      quantity: data.quantity,
      message: data.message || null,
    })
    .returning();
  return row;
}

export async function getOpenLot(db: Db, listingId: number) {
  const [row] = await db
    .select({ listing: listings, device: devices })
    .from(listings)
    .innerJoin(devices, eq(listings.deviceId, devices.id))
    .where(and(eq(listings.id, listingId), eq(listings.status, "open")));
  return row ?? null;
}

export async function listEnquiries(db: Db) {
  return db
    .select({ enquiry: listingEnquiries, listing: listings, device: devices })
    .from(listingEnquiries)
    .innerJoin(listings, eq(listingEnquiries.listingId, listings.id))
    .innerJoin(devices, eq(listings.deviceId, devices.id))
    .orderBy(desc(listingEnquiries.createdAt));
}

export async function setEnquiryStatus(db: Db, id: number, status: "new" | "contacted" | "closed") {
  const [row] = await db.update(listingEnquiries).set({ status }).where(eq(listingEnquiries.id, id)).returning();
  if (!row) throw new DomainError("ENQUIRY_NOT_FOUND", "That enquiry no longer exists.");
  return row;
}

/** Every lot (any status), newest first, for Wholesale Sales. */
export async function listAllLots(db: Db) {
  return db
    .select({ listing: listings, device: devices })
    .from(listings)
    .innerJoin(devices, eq(listings.deviceId, devices.id))
    .orderBy(desc(listings.createdAt));
}

export async function setLotStatus(db: Db, id: number, status: "open" | "sold" | "withdrawn") {
  const [row] = await db.update(listings).set({ status }).where(eq(listings.id, id)).returning();
  if (!row) throw new DomainError("LOT_NOT_FOUND", "That lot no longer exists.");
  return row;
}
