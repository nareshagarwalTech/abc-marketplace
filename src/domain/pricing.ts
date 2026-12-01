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

/** A quote can be redeemed for this many days after it is created. */
export const QUOTE_VALIDITY_DAYS = 14;

/** Below this payout ABC Co offers free recycling instead of cash. */
export const MIN_PAYOUT_CENTS = 500;

export const MAX_MULTIPLIER_BPS = 10_000;

const DAY_MS = 24 * 60 * 60 * 1000;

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
