/**
 * Trade-in pricing rules. Pure functions, no I/O.
 * Business rules are documented in kb/domain/trade-in-quotes.md and kb/domain/grading.md;
 * keep the two in sync.
 */

export const GRADES = ["A", "B", "C", "D"] as const;
export type Grade = (typeof GRADES)[number];

export const GRADE_LABELS: Record<Grade, string> = {
  A: "Like new",
  B: "Light wear",
  C: "Heavy wear",
  D: "Damaged / not working",
};

/** What each grade means, in the customer's words. Same definitions as kb/domain/grading.md; keep the two in sync. */
export const GRADE_DEFINITIONS: Record<Grade, string> = {
  A: "No visible scratches, battery health at least 85%, everything works",
  B: "Light scratches on the body or screen, everything works",
  C: "Deep scratches, dents or chipped corners, everything works",
  D: "Cracked screen or back, or something doesn't work (camera, Face ID, charging)",
};

/** Grade letter with its customer-facing label, e.g. "C – Heavy wear". Shared so every screen shows the same text. */
export function formatGradeWithLabel(grade: Grade): string {
  return `${grade} – ${GRADE_LABELS[grade]}`;
}

/** A quote can be redeemed for this many days after it is created. */
export const QUOTE_VALIDITY_DAYS = 14;

/** Below this payout ABC Co offers free recycling instead of cash. */
export const MIN_PAYOUT_CENTS = 500;

export const MAX_MULTIPLIER_BPS = 10_000;

/** A base price change larger than this many percent must be confirmed by staff (kb/features/admin-pricing.md). */
export const PRICE_CONFIRMATION_THRESHOLD_PERCENT = 25;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * True when the new base price differs from the current one by MORE than the threshold (exactly 25% is allowed).
 * Integer cents only, so there is no floating point rounding at the boundary.
 * A current price of 0 has no meaningful percentage: any positive new price needs confirmation, 0 to 0 does not.
 */
export function requiresPriceConfirmation(oldCents: number, newCents: number): boolean {
  return Math.abs(newCents - oldCents) * 100 > oldCents * PRICE_CONFIRMATION_THRESHOLD_PERCENT;
}

/** Signed percentage change for display, one decimal place. Undefined when the current price is 0. */
export function percentChange(oldCents: number, newCents: number): number | undefined {
  if (oldCents === 0) return undefined;
  return Math.round(((newCents - oldCents) * 1000) / oldCents) / 10;
}

/**
 * Quote price = base price x grade multiplier, rounded DOWN to a whole dollar.
 * Returns 0 ("recycle only") when the result is below MIN_PAYOUT_CENTS.
 */
export function calculateQuotePriceCents(basePriceCents: number, multiplierBps: number): number {
  if (!Number.isInteger(basePriceCents) || basePriceCents < 0) {
    throw new RangeError("basePriceCents must be a non-negative integer");
  }
  if (!Number.isInteger(multiplierBps) || multiplierBps < 0 || multiplierBps > MAX_MULTIPLIER_BPS) {
    throw new RangeError(`multiplierBps must be an integer between 0 and ${MAX_MULTIPLIER_BPS}`);
  }
  const raw = Math.floor((basePriceCents * multiplierBps) / MAX_MULTIPLIER_BPS);
  const wholeDollars = Math.floor(raw / 100) * 100;
  return wholeDollars < MIN_PAYOUT_CENTS ? 0 : wholeDollars;
}

export function quoteExpiresAt(createdAt: Date): Date {
  return new Date(createdAt.getTime() + QUOTE_VALIDITY_DAYS * DAY_MS);
}

export function isQuoteExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return now.getTime() >= expiresAt.getTime();
}

/** Whole days left before expiry, never negative. */
export function daysUntilExpiry(expiresAt: Date, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / DAY_MS));
}

/**
 * The best price on offer for a device: its grade A price, used for "up to $X" on the home page.
 * Uses the same rule as a real quote, so it is never higher than what a customer can actually get.
 */
export function bestOfferCents(basePriceCents: number, multipliers: Record<Grade, number>): number {
  return Math.max(...GRADES.map((g) => calculateQuotePriceCents(basePriceCents, multipliers[g] ?? 0)));
}
