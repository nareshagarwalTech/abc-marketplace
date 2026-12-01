import { describe, expect, it } from "vitest";
import {
  MIN_PAYOUT_CENTS,
  QUOTE_VALIDITY_DAYS,
  calculateQuotePriceCents,
  daysUntilExpiry,
  isQuoteExpired,
  quoteExpiresAt,
} from "./pricing";

describe("calculateQuotePriceCents", () => {
  it("applies the grade multiplier to the base price", () => {
    expect(calculateQuotePriceCents(30_000, 8_000)).toBe(24_000);
  });

  it("rounds down to a whole dollar", () => {
    expect(calculateQuotePriceCents(21_099, 5_500)).toBe(11_600); // 11604.45 -> $116
  });

  it("returns 0 (recycle only) below the minimum payout", () => {
    expect(calculateQuotePriceCents(2_000, 2_000)).toBe(0); // $4 < $5
    expect(MIN_PAYOUT_CENTS).toBe(500);
  });

  it("pays exactly the minimum payout", () => {
    expect(calculateQuotePriceCents(2_500, 2_000)).toBe(500);
  });

  it.each([
    [-1, 10_000],
    [1.5, 10_000],
    [10_000, -1],
    [10_000, 10_001],
  ])("rejects invalid input base=%s bps=%s", (base, bps) => {
    expect(() => calculateQuotePriceCents(base, bps)).toThrow(RangeError);
  });
});

describe("quote expiry", () => {
  const created = new Date("2026-12-01T12:00:00Z");

  it(`expires ${QUOTE_VALIDITY_DAYS} days after creation`, () => {
    expect(quoteExpiresAt(created).toISOString()).toBe("2026-12-15T12:00:00.000Z");
  });

  it("is valid until the expiry instant and expired from it", () => {
    const expires = quoteExpiresAt(created);
    expect(isQuoteExpired(expires, new Date(expires.getTime() - 1))).toBe(false);
    expect(isQuoteExpired(expires, expires)).toBe(true);
  });

  it("counts whole days left, never negative", () => {
    const expires = quoteExpiresAt(created);
    expect(daysUntilExpiry(expires, created)).toBe(14);
    expect(daysUntilExpiry(expires, new Date("2026-12-20T00:00:00Z"))).toBe(0);
  });
});
