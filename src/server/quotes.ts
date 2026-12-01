import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { devices, gradeMultipliers, quotes } from "@/db/schema";
import { GRADES, calculateQuotePriceCents, quoteExpiresAt } from "@/domain/pricing";
import { DomainError } from "@/lib/errors";

export const createQuoteInput = z.object({
  deviceId: z.coerce
    .number({ error: "Choose a device" })
    .int({ error: "Choose a device" })
    .positive({ error: "Choose a device" }),
  grade: z.enum(GRADES, { error: "Choose a condition" }),
});
export type CreateQuoteInput = z.infer<typeof createQuoteInput>;

export async function createQuote(db: Db, input: CreateQuoteInput, now: Date = new Date()) {
  const { deviceId, grade } = createQuoteInput.parse(input);

  const [device] = await db
    .select()
    .from(devices)
    .where(and(eq(devices.id, deviceId), eq(devices.active, true)));
  if (!device) throw new DomainError("DEVICE_NOT_FOUND", "We don't currently buy that device.");

  const [multiplier] = await db.select().from(gradeMultipliers).where(eq(gradeMultipliers.grade, grade));
  if (!multiplier) throw new DomainError("PRICING_NOT_CONFIGURED", "Pricing is not configured for that condition.");

  const [quote] = await db
    .insert(quotes)
    .values({
      deviceId,
      grade,
      priceCents: calculateQuotePriceCents(device.basePriceCents, multiplier.multiplierBps),
      basePriceCents: device.basePriceCents,
      createdAt: now,
      expiresAt: quoteExpiresAt(now),
    })
    .returning();
  return quote;
}

const quoteId = z.uuid();

export async function getQuoteWithDevice(db: Db, id: string) {
  if (!quoteId.safeParse(id).success) return null;
  const [row] = await db
    .select({ quote: quotes, device: devices })
    .from(quotes)
    .innerJoin(devices, eq(quotes.deviceId, devices.id))
    .where(eq(quotes.id, id));
  return row ?? null;
}
