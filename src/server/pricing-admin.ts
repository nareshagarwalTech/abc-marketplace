import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { devices, gradeMultipliers } from "@/db/schema";
import {
  GRADES,
  MAX_MULTIPLIER_BPS,
  calculateQuotePriceCents,
  percentChange,
  requiresPriceConfirmation,
  type Grade,
} from "@/domain/pricing";
import { ConfirmationRequiredError, DomainError } from "@/lib/errors";
import { getGradeMultipliers, listActiveDevices } from "./catalog";

/** Upper bound protects against fat-finger prices (e.g. an extra zero). */
export const MAX_BASE_PRICE_CENTS = 200_000;

export const updateBasePriceInput = z.object({
  deviceId: z.coerce.number().int().positive(),
  basePriceDollars: z.coerce
    .number()
    .min(0, { message: "Price can't be negative" })
    .max(MAX_BASE_PRICE_CENTS / 100, { message: `Price can't exceed $${MAX_BASE_PRICE_CENTS / 100}` }),
});

/**
 * Saves a new base price. A change of more than 25% needs `confirmed: true`, otherwise a
 * ConfirmationRequiredError is thrown and nothing is saved. Enforced here so skipping the UI cannot bypass it.
 */
export async function updateBasePrice(db: Db, input: z.input<typeof updateBasePriceInput> & { confirmed?: boolean }) {
  const { deviceId, basePriceDollars } = updateBasePriceInput.parse(input);
  const newCents = Math.round(basePriceDollars * 100);

  const [current] = await db
    .select({ basePriceCents: devices.basePriceCents })
    .from(devices)
    .where(eq(devices.id, deviceId));
  if (!current) throw new DomainError("DEVICE_NOT_FOUND", "Device not found.");

  const oldCents = current.basePriceCents;
  if (input.confirmed !== true && requiresPriceConfirmation(oldCents, newCents)) {
    throw new ConfirmationRequiredError("This price change is more than 25%. Please confirm it.", {
      oldCents,
      newCents,
      percent: percentChange(oldCents, newCents),
    });
  }

  const updated = await db
    .update(devices)
    .set({ basePriceCents: newCents })
    .where(eq(devices.id, deviceId))
    .returning({ id: devices.id });
  if (updated.length === 0) throw new DomainError("DEVICE_NOT_FOUND", "Device not found.");
}

export const updateMultiplierInput = z.object({
  grade: z.enum(GRADES),
  percent: z.coerce
    .number()
    .int({ message: "Use a whole percentage" })
    .min(0)
    .max(MAX_MULTIPLIER_BPS / 100),
});

export async function updateGradeMultiplier(db: Db, input: z.input<typeof updateMultiplierInput>) {
  const { grade, percent } = updateMultiplierInput.parse(input);
  await db
    .update(gradeMultipliers)
    .set({ multiplierBps: percent * 100, updatedAt: new Date() })
    .where(eq(gradeMultipliers.grade, grade));
}

export type PriceReportRow = {
  id: number;
  brand: string;
  model: string;
  storageGb: number;
  basePriceCents: number;
  /** Quote price per grade in cents; 0 means "recycle only" (below the minimum payout). */
  pricesCents: Record<Grade, number>;
};

/**
 * Read-only report: what a customer would be offered for each active device at each grade, using the same
 * calculation as quotes (kb/domain/trade-in-quotes.md) and the current multipliers.
 */
export async function getPriceReport(db: Db): Promise<PriceReportRow[]> {
  const [activeDevices, multipliers] = await Promise.all([listActiveDevices(db), getGradeMultipliers(db)]);
  return activeDevices.map((d) => {
    const pricesCents = {} as Record<Grade, number>;
    for (const g of GRADES) pricesCents[g] = calculateQuotePriceCents(d.basePriceCents, multipliers[g] ?? 0);
    return {
      id: d.id,
      brand: d.brand,
      model: d.model,
      storageGb: d.storageGb,
      basePriceCents: d.basePriceCents,
      pricesCents,
    };
  });
}
