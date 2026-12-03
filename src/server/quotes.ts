import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { devices, gradeMultipliers, quotes } from "@/db/schema";
import {
  GRADES,
  applyPromoBonus,
  calculateQuotePriceCents,
  isPromoCode,
  normalizePromoCode,
  quoteExpiresAt,
} from "@/domain/pricing";
import { DomainError } from "@/lib/errors";

export const PROMO_CODE_INVALID_MESSAGE = "That promo code isn't recognised.";

export const createQuoteInput = z.object({
  deviceId: z.coerce
    .number({ error: "Choose a device" })
    .int({ error: "Choose a device" })
    .positive({ error: "Choose a device" }),
  grade: z.enum(GRADES, { error: "Choose a condition" }),
  promoCode: z.string().max(100, { error: PROMO_CODE_INVALID_MESSAGE }).optional(),
});
export type CreateQuoteInput = z.input<typeof createQuoteInput>;

export async function createQuote(db: Db, input: CreateQuoteInput, now: Date = new Date()) {
  const { deviceId, grade, promoCode } = createQuoteInput.parse(input);
  const entered = normalizePromoCode(promoCode);
  if (entered !== null && !isPromoCode(entered))
    throw new DomainError("PROMO_CODE_INVALID", PROMO_CODE_INVALID_MESSAGE);

  const [device] = await db
    .select()
    .from(devices)
    .where(and(eq(devices.id, deviceId), eq(devices.active, true)));
  if (!device) throw new DomainError("DEVICE_NOT_FOUND", "We don't currently buy that device.");

  const [multiplier] = await db.select().from(gradeMultipliers).where(eq(gradeMultipliers.grade, grade));
  if (!multiplier) throw new DomainError("PRICING_NOT_CONFIGURED", "Pricing is not configured for that condition.");

  // priceCents is the total the customer is paid: the computed price plus any promo bonus (none for recycle-only).
  const promo = applyPromoBonus(calculateQuotePriceCents(device.basePriceCents, multiplier.multiplierBps), entered);
  const [quote] = await db
    .insert(quotes)
    .values({
      deviceId,
      grade,
      priceCents: promo.totalCents,
      promoCode: promo.code,
      promoBonusCents: promo.code ? promo.bonusCents : null,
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
