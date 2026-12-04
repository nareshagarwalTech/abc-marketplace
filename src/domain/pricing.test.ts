import { describe, expect, it } from "vitest";
import {
  GRADES,
  GRADE_DEFINITIONS,
  GRADE_LABELS,
  MIN_PAYOUT_CENTS,
  QUOTE_VALIDITY_DAYS,
  applyPromoBonus,
  bestOfferCents,
  calculateQuotePriceCents,
  daysUntilExpiry,
  formatGradeWithLabel,
  isPromoCode,
  isQuoteExpired,
  normalizePromoCode,
  percentChange,
  quoteExpiresAt,
  requiresPriceConfirmation,
} from "./pricing";

describe("requiresPriceConfirmation", () => {
  it("AC1: a drop from $290 to $29 (-90%) requires confirmation", () => {
    expect(requiresPriceConfirmation(29_000, 2_900)).toBe(true);
  });

  it("AC4: exactly 25% up or down does not require confirmation", () => {
    expect(requiresPriceConfirmation(20_000, 25_000)).toBe(false); // +25%
    expect(requiresPriceConfirmation(20_000, 15_000)).toBe(false); // -25%
    expect(requiresPriceConfirmation(29_000, 36_200)).toBe(false); // +24.83%
    expect(requiresPriceConfirmation(29_000, 36_250)).toBe(false); // exactly +25%
    expect(requiresPriceConfirmation(29_000, 21_800)).toBe(false); // -24.83%
    expect(requiresPriceConfirmation(29_000, 21_750)).toBe(false); // exactly -25%
  });

  it("AC5: more than 25% up or down requires confirmation", () => {
    expect(requiresPriceConfirmation(20_000, 25_100)).toBe(true);
    expect(requiresPriceConfirmation(20_000, 14_900)).toBe(true);
    expect(requiresPriceConfirmation(29_000, 36_300)).toBe(true); // +25.17%
    expect(requiresPriceConfirmation(29_000, 21_700)).toBe(true); // -25.17%
  });

  it("does not require confirmation when the price is unchanged", () => {
    expect(requiresPriceConfirmation(20_000, 20_000)).toBe(false);
  });

  it("edge case: from a current price of 0, any positive price requires confirmation but 0 to 0 does not", () => {
    expect(requiresPriceConfirmation(0, 100)).toBe(true);
    expect(requiresPriceConfirmation(0, 0)).toBe(false);
  });
});

describe("percentChange", () => {
  it("returns the signed percentage with one decimal", () => {
    expect(percentChange(29_000, 2_900)).toBe(-90);
    expect(percentChange(20_000, 25_100)).toBe(25.5);
  });

  it("returns undefined when the current price is 0", () => {
    expect(percentChange(0, 500)).toBeUndefined();
  });
});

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

describe("formatGradeWithLabel", () => {
  it('AC1: shows the letter and its label, e.g. "C – Heavy wear"', () => {
    expect(formatGradeWithLabel("C")).toBe("C – Heavy wear");
  });

  it("AC2: builds every grade from GRADE_LABELS, the source the quote form uses", () => {
    for (const grade of GRADES) {
      expect(formatGradeWithLabel(grade)).toBe(`${grade} – ${GRADE_LABELS[grade]}`);
    }
  });
});

describe('best offer (home page "up to" price)', () => {
  const defaults = { A: 10_000, B: 8_000, C: 5_500, D: 2_000 } as const;
  it("is the highest grade price, using the quote rule (rounded down to a dollar)", () => {
    expect(bestOfferCents(29_050, defaults)).toBe(29_000);
  });
  it("follows changed multipliers", () => {
    expect(bestOfferCents(29_000, { ...defaults, A: 9_000 })).toBe(26_100);
  });
  it("is 0 when every grade is below the minimum payout", () => {
    expect(bestOfferCents(400, defaults)).toBe(0);
  });
});

describe("promo bonus", () => {
  // iPhone 14 128GB: base $290 with the default multipliers (seed).
  it("AC1: grade B $232 gets a $11.60 bonus, total $243.60", () => {
    expect(applyPromoBonus(23_200, "ABCFRIDAY")).toEqual({ code: "ABCFRIDAY", bonusCents: 1_160, totalCents: 24_360 });
  });

  it("AC1: grade A $290 gets $14.50, total $304.50", () => {
    expect(applyPromoBonus(29_000, "ABCFRIDAY")).toEqual({ code: "ABCFRIDAY", bonusCents: 1_450, totalCents: 30_450 });
  });

  it("AC1: grade C $159 (159.50 rounded down) gets $7.95, total $166.95", () => {
    const price = calculateQuotePriceCents(29_000, 5_500);
    expect(price).toBe(15_900);
    expect(applyPromoBonus(price, "ABCFRIDAY")).toEqual({ code: "ABCFRIDAY", bonusCents: 795, totalCents: 16_695 });
  });

  it("rounds the bonus to the nearest cent", () => {
    expect(applyPromoBonus(510, "ABCFRIDAY").bonusCents).toBe(26); // 25.5 cents -> 26
    expect(applyPromoBonus(509, "ABCFRIDAY").bonusCents).toBe(25); // 25.45 cents -> 25
  });

  it("AC2: no code means no bonus", () => {
    expect(applyPromoBonus(23_200, null)).toEqual({ code: null, bonusCents: 0, totalCents: 23_200 });
  });

  it("AC6: a recycle-only price of 0 gets no bonus", () => {
    expect(applyPromoBonus(0, "ABCFRIDAY")).toEqual({ code: null, bonusCents: 0, totalCents: 0 });
  });

  it("AC6: a price below the $5 minimum gets no bonus; exactly $5 does", () => {
    expect(applyPromoBonus(MIN_PAYOUT_CENTS - 1, "ABCFRIDAY").bonusCents).toBe(0);
    expect(applyPromoBonus(MIN_PAYOUT_CENTS, "ABCFRIDAY").bonusCents).toBe(25);
  });

  it("AC1/AC5: normalises case and spaces; blank is no code; anything else is not a promo code", () => {
    expect(normalizePromoCode("  abcfriday ")).toBe("ABCFRIDAY");
    expect(normalizePromoCode("")).toBeNull();
    expect(normalizePromoCode("   ")).toBeNull();
    expect(normalizePromoCode(undefined)).toBeNull();
    expect(isPromoCode("ABCFRIDAY")).toBe(true);
    expect(isPromoCode("ABCFRIDAY2")).toBe(false);
    expect(isPromoCode("toString")).toBe(false);
  });
});

describe("grade definitions", () => {
  it("defines every grade", () => {
    for (const g of GRADES) expect(GRADE_DEFINITIONS[g].length).toBeGreaterThan(10);
  });
});
