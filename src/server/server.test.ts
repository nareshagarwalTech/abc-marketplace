import { and, eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { devices, gradeMultipliers, quotes } from "@/db/schema";
import { DEMO_DEVICES } from "@/db/demo-data";
import { SEED_DEVICES } from "@/db/seed";
import { GRADES, applyPromoBonus, calculateQuotePriceCents } from "@/domain/pricing";
import { ConfirmationRequiredError, DomainError } from "@/lib/errors";
import { createTestDb } from "@/test/db";
import { getGradeMultipliers, listActiveDevices, listGradeMultiplierRows } from "./catalog";
import { buildOpenListingsCsv, isNewListing, searchOpenListings } from "./listings";
import { getPriceReport, updateBasePrice, updateGradeMultiplier } from "./pricing-admin";
import { createQuote, getQuoteWithDevice } from "./quotes";

let db: Db;

beforeAll(async () => {
  db = await createTestDb();
});

describe("catalog", () => {
  it("lists the seeded active devices", async () => {
    expect(await listActiveDevices(db)).toHaveLength(SEED_DEVICES.length + DEMO_DEVICES.length);
  });
});

describe("createQuote", () => {
  it("prices a quote from base price and grade multiplier, valid 14 days", async () => {
    const [device] = await db.select().from(devices).where(eq(devices.model, "iPhone 14")).limit(1);
    const now = new Date("2026-12-01T00:00:00Z");
    const quote = await createQuote(db, { deviceId: device.id, grade: "B" }, now);

    expect(quote.priceCents).toBe(Math.floor((device.basePriceCents * 0.8) / 100) * 100);
    expect(quote.expiresAt.toISOString()).toBe("2026-12-15T00:00:00.000Z");

    const loaded = await getQuoteWithDevice(db, quote.id);
    expect(loaded?.device.model).toBe("iPhone 14");
  });

  describe("promo code", () => {
    async function iphone14() {
      // 128GB: base $290 in the seed.
      const [device] = await db
        .select()
        .from(devices)
        .where(and(eq(devices.model, "iPhone 14"), eq(devices.storageGb, 128)));
      return device;
    }

    it("AC2: an empty code stores no code and no bonus", async () => {
      const device = await iphone14();
      const quote = await createQuote(db, { deviceId: device.id, grade: "B", promoCode: "" });
      expect(quote.promoCode).toBeNull();
      expect(quote.promoBonusCents).toBeNull();
      expect(quote.priceCents).toBe(23_200);
    });

    it("AC3: ABCFRIDAY stores the code and bonus, and the total equals the shared calculation the form uses", async () => {
      const device = await iphone14();
      const [multiplier] = await db.select().from(gradeMultipliers).where(eq(gradeMultipliers.grade, "B"));
      const shared = applyPromoBonus(
        calculateQuotePriceCents(device.basePriceCents, multiplier.multiplierBps),
        "ABCFRIDAY",
      );
      const quote = await createQuote(db, { deviceId: device.id, grade: "B", promoCode: " abcfriday " });
      // $290 x 80% = $232.00; bonus 5% = $11.60; total $243.60
      expect(quote.promoCode).toBe("ABCFRIDAY");
      expect(quote.promoBonusCents).toBe(1_160);
      expect(quote.priceCents).toBe(24_360);
      expect(quote.priceCents).toBe(shared.totalCents);
      const loaded = await getQuoteWithDevice(db, quote.id);
      expect(loaded?.quote.promoCode).toBe("ABCFRIDAY");
      expect(loaded?.quote.promoBonusCents).toBe(1_160);
    });

    it("AC5: an unrecognised code creates no quote and returns an error", async () => {
      const device = await iphone14();
      const before = (await db.select().from(quotes)).length;
      await expect(createQuote(db, { deviceId: device.id, grade: "B", promoCode: "SAVE10" })).rejects.toMatchObject({
        code: "PROMO_CODE_INVALID",
      });
      expect((await db.select().from(quotes)).length).toBe(before);
    });

    it("AC6: a recycle-only quote with ABCFRIDAY shows no bonus", async () => {
      const [cheap] = await db
        .insert(devices)
        .values({ brand: "Test", model: "Recycle only", storageGb: 16, basePriceCents: 2_000, active: true })
        .returning();
      try {
        const quote = await createQuote(db, { deviceId: cheap.id, grade: "D", promoCode: "ABCFRIDAY" }); // $20 x 20% = $4 < $5
        expect(quote.priceCents).toBe(0);
        expect(quote.promoCode).toBeNull();
        expect(quote.promoBonusCents).toBeNull();
      } finally {
        // Other tests in this file count devices and quotes, so leave the shared database as we found it.
        await db.delete(quotes).where(eq(quotes.deviceId, cheap.id));
        await db.delete(devices).where(eq(devices.id, cheap.id));
      }
    });
  });

  it("refuses inactive devices", async () => {
    const [device] = await db.update(devices).set({ active: false }).where(eq(devices.model, "Pixel 7")).returning();
    await expect(createQuote(db, { deviceId: device.id, grade: "A" })).rejects.toBeInstanceOf(DomainError);
  });

  it("returns null for unknown or malformed quote ids", async () => {
    expect(await getQuoteWithDevice(db, "not-a-uuid")).toBeNull();
    expect(await getQuoteWithDevice(db, "00000000-0000-4000-8000-000000000000")).toBeNull();
  });
});

describe("listings", () => {
  it("filters open lots by brand and grade", async () => {
    const apple = await searchOpenListings(db, { brand: "Apple" });
    expect(apple.length).toBeGreaterThan(0);
    expect(apple.every((r) => r.device.brand === "Apple")).toBe(true);

    const gradeD = await searchOpenListings(db, { grade: "D" });
    expect(gradeD.every((r) => r.listing.grade === "D")).toBe(true);
  });

  describe("isNewListing (fixed clock)", () => {
    const now = new Date("2026-12-01T12:00:00Z");
    const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000);

    it("AC1: a lot listed 47 hours ago is new", () => {
      expect(isNewListing(hoursAgo(47), now)).toBe(true);
    });

    it("AC3: a lot listed exactly 48 hours ago is new (inclusive window)", () => {
      expect(isNewListing(hoursAgo(48), now)).toBe(true);
    });

    it("AC2: a lot listed 49 hours ago is not new", () => {
      expect(isNewListing(hoursAgo(49), now)).toBe(false);
    });

    it("AC7: a missing or future timestamp is not new", () => {
      expect(isNewListing(null, now)).toBe(false);
      expect(isNewListing(undefined, now)).toBe(false);
      expect(isNewListing(new Date(Number.NaN), now)).toBe(false);
      expect(isNewListing(new Date(now.getTime() + 1), now)).toBe(false);
      expect(isNewListing(hoursAgo(-5), now)).toBe(false);
    });
  });

  it("AC4: filtering keeps the brand, model, unit price ordering and the same new/older split", async () => {
    const now = new Date();
    const unfiltered = await searchOpenListings(db);
    const filtered = await searchOpenListings(db, { brand: "Apple", grade: "A" });
    const flagOf = (r: (typeof unfiltered)[number]) => isNewListing(r.listing.createdAt, now);

    // Same rows, in the same relative order, as the unfiltered list (order is the database's brand/model/price order).
    const expectedIds = unfiltered
      .filter((r) => r.device.brand === "Apple" && r.listing.grade === "A")
      .map((r) => r.listing.id);
    expect(filtered.map((r) => r.listing.id)).toEqual(expectedIds);

    // The badge flag of each lot does not depend on the filter, and the filtered set mixes new and older lots.
    const unfilteredFlags = new Map(unfiltered.map((r) => [r.listing.id, flagOf(r)]));
    expect(filtered.every((r) => flagOf(r) === unfilteredFlags.get(r.listing.id))).toBe(true);
    expect(filtered.map(flagOf)).toContain(true);
    expect(filtered.map(flagOf)).toContain(false);
  });

  it("AC5: sold and withdrawn lots are never returned, even when recently listed", async () => {
    const rows = await searchOpenListings(db);
    expect(rows.every((r) => r.listing.status === "open")).toBe(true);
    expect(rows.some((r) => r.device.model === "iPhone 14" && r.device.storageGb === 256)).toBe(false);
  });
});

describe("open lots CSV", () => {
  it("AC1: has the agreed columns and one line per open lot", async () => {
    const [header, ...lines] = (await buildOpenListingsCsv(db)).trimEnd().split("\r\n");
    expect(header).toBe("Brand,Model,Storage (GB),Grade,Quantity,Unit price (USD)");
    expect(lines).toHaveLength((await searchOpenListings(db)).length);
    // Seed: iPhone 13 128GB, grade A, 40 units at 26500 cents.
    expect(lines).toContain("Apple,iPhone 13,128,A,40,265.00");
  });

  it("AC2: contains only the lots matching the filters", async () => {
    const [, ...lines] = (await buildOpenListingsCsv(db, { brand: "Samsung", grade: "B" })).trimEnd().split("\r\n");
    // Seed: the only Samsung grade B lot is Galaxy S22 128GB, 80 units at 15900 cents.
    expect(lines).toEqual(["Samsung,Galaxy S22,128,B,80,159.00"]);
  });

  it("AC4: has only the header row when no lot matches", async () => {
    // Seed: Google has lots in grades A, B and C only.
    expect(await buildOpenListingsCsv(db, { brand: "Google", grade: "D" })).toBe(
      "Brand,Model,Storage (GB),Grade,Quantity,Unit price (USD)\r\n",
    );
  });
});

describe("pricing admin", () => {
  it("updates a base price in dollars", async () => {
    const [device] = await db.select().from(devices).limit(1);
    await updateBasePrice(db, { deviceId: device.id, basePriceDollars: 199 });
    const [after] = await db.select().from(devices).where(eq(devices.id, device.id));
    expect(after.basePriceCents).toBe(19_900);
  });

  it("rejects fat-finger prices above the cap", async () => {
    const [device] = await db.select().from(devices).limit(1);
    await expect(updateBasePrice(db, { deviceId: device.id, basePriceDollars: 99_999 })).rejects.toThrow();
  });

  async function deviceWithPrice(cents: number) {
    const [device] = await db.select().from(devices).limit(1);
    await db.update(devices).set({ basePriceCents: cents }).where(eq(devices.id, device.id));
    return device.id;
  }
  async function priceOf(id: number) {
    const [row] = await db.select().from(devices).where(eq(devices.id, id));
    return row.basePriceCents;
  }

  it("AC1/AC6: rejects a >25% change without the confirm flag and saves nothing", async () => {
    const id = await deviceWithPrice(29_000);
    const error = await updateBasePrice(db, { deviceId: id, basePriceDollars: 29 }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ConfirmationRequiredError);
    expect((error as ConfirmationRequiredError).details).toEqual({ oldCents: 29_000, newCents: 2_900, percent: -90 });
    expect(await priceOf(id)).toBe(29_000);
    // an explicit false is the same as no flag
    await expect(updateBasePrice(db, { deviceId: id, basePriceDollars: 29, confirmed: false })).rejects.toBeInstanceOf(
      ConfirmationRequiredError,
    );
    expect(await priceOf(id)).toBe(29_000);
  });

  it("AC2: saves a >25% change when confirmed, and new quotes use it", async () => {
    const id = await deviceWithPrice(29_000);
    await updateBasePrice(db, { deviceId: id, basePriceDollars: 29, confirmed: true });
    expect(await priceOf(id)).toBe(2_900);
    const quote = await createQuote(db, { deviceId: id, grade: "A" });
    // $29 base x 100% grade A = $29, rounded down to whole dollars
    expect(quote.priceCents).toBe(2_900);
  });

  it("AC4: saves without confirmation at exactly 25% and within it", async () => {
    const id = await deviceWithPrice(20_000);
    await updateBasePrice(db, { deviceId: id, basePriceDollars: 250 }); // +25%
    expect(await priceOf(id)).toBe(25_000);
    await updateBasePrice(db, { deviceId: id, basePriceDollars: 200 }); // -20%
    await updateBasePrice(db, { deviceId: id, basePriceDollars: 150 }); // -25%
    expect(await priceOf(id)).toBe(15_000);

    const id2 = await deviceWithPrice(29_000);
    await updateBasePrice(db, { deviceId: id2, basePriceDollars: 362 }); // +24.8%
    expect(await priceOf(id2)).toBe(36_200);
    await updateBasePrice(db, { deviceId: id2, basePriceDollars: 290 });
    await updateBasePrice(db, { deviceId: id2, basePriceDollars: 218 }); // -24.8%
    expect(await priceOf(id2)).toBe(21_800);
  });

  it("AC5: requires confirmation just beyond 25%", async () => {
    const id = await deviceWithPrice(20_000);
    for (const dollars of [251, 149]) {
      await expect(updateBasePrice(db, { deviceId: id, basePriceDollars: dollars })).rejects.toBeInstanceOf(
        ConfirmationRequiredError,
      );
    }
    const id2 = await deviceWithPrice(29_000);
    for (const dollars of [363, 217]) {
      await expect(updateBasePrice(db, { deviceId: id2, basePriceDollars: dollars })).rejects.toBeInstanceOf(
        ConfirmationRequiredError,
      );
    }
    expect(await priceOf(id)).toBe(20_000);
    expect(await priceOf(id2)).toBe(29_000);
  });

  it("AC8: over-cap and invalid values give the validation error, not a confirmation", async () => {
    const id = await deviceWithPrice(29_000);
    for (const dollars of [2_001, "abc", -5]) {
      const error = await updateBasePrice(db, { deviceId: id, basePriceDollars: dollars }).catch((e: unknown) => e);
      expect(error).not.toBeInstanceOf(ConfirmationRequiredError);
      expect(error).toBeInstanceOf(Error);
    }
    expect(await priceOf(id)).toBe(29_000);
  });

  it("edge case: from a current price of 0, a positive price needs confirmation and 0 to 0 does not", async () => {
    const id = await deviceWithPrice(0);
    await updateBasePrice(db, { deviceId: id, basePriceDollars: 0 });
    const error = await updateBasePrice(db, { deviceId: id, basePriceDollars: 10 }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ConfirmationRequiredError);
    expect((error as ConfirmationRequiredError).details.percent).toBeUndefined();
    expect(await priceOf(id)).toBe(0);
  });

  it("updates a grade multiplier as a percentage", async () => {
    await updateGradeMultiplier(db, { grade: "C", percent: 50 });
    expect((await getGradeMultipliers(db)).C).toBe(5_000);
  });

  // ABC-501. grade_multipliers.updated_at is NOT NULL, so a missing value is covered at component level.
  describe("grade multiplier last-changed times", () => {
    const known = {
      A: new Date("2026-01-01T10:00:00.000Z"),
      B: new Date("2026-02-02T11:00:00.000Z"),
      C: new Date("2026-03-03T12:00:00.000Z"),
      D: new Date("2026-04-04T13:00:00.000Z"),
    } as const;

    async function updatedAtByGrade() {
      return Object.fromEntries((await listGradeMultiplierRows(db)).map((r) => [r.grade, r.updatedAt.getTime()]));
    }

    it("AC1: returns each grade's own updated_at", async () => {
      for (const [grade, updatedAt] of Object.entries(known)) {
        await db
          .update(gradeMultipliers)
          .set({ updatedAt })
          .where(eq(gradeMultipliers.grade, grade as keyof typeof known));
      }
      const rows = await listGradeMultiplierRows(db);
      expect(rows.map((r) => r.grade).sort()).toEqual(["A", "B", "C", "D"]);
      expect(await updatedAtByGrade()).toEqual({
        A: known.A.getTime(),
        B: known.B.getTime(),
        C: known.C.getTime(),
        D: known.D.getTime(),
      });
    });

    it("AC2: saving one multiplier changes only that grade's updated_at", async () => {
      await updateGradeMultiplier(db, { grade: "B", percent: 75 });
      const after = await updatedAtByGrade();
      expect(after.B).toBeGreaterThan(known.B.getTime());
      expect(after.A).toBe(known.A.getTime());
      expect(after.C).toBe(known.C.getTime());
      expect(after.D).toBe(known.D.getTime());
    });
  });
});

describe("price report", () => {
  // A fresh database so other suites' edits to prices, multipliers or active flags do not leak in.
  let reportDb: Db;
  beforeAll(async () => {
    reportDb = await createTestDb();
  });

  type Rows = Awaited<ReturnType<typeof getPriceReport>>;
  function row(rows: Rows, model: string, storageGb: number) {
    const found = rows.find((r) => r.model === model && r.storageGb === storageGb);
    if (!found) throw new Error(`no report row for ${model} ${storageGb}`);
    return found;
  }

  it("AC1: has one row per active device with brand, model, storage, base price and a price per grade", async () => {
    const rows = await getPriceReport(reportDb);
    const active = await reportDb.select().from(devices).where(eq(devices.active, true));
    expect(rows).toHaveLength(active.length); // base seed + demo business devices
    const r = row(rows, "iPhone 14", 128);
    expect(r.brand).toBe("Apple");
    expect(r.basePriceCents).toBe(29_000);
    expect(Object.keys(r.pricesCents).sort()).toEqual([...GRADES]);
  });

  it("AC2: iPhone 14 128GB at $290 with default multipliers is A $290, B $232, C $159, D $58", async () => {
    const r = row(await getPriceReport(reportDb), "iPhone 14", 128);
    // 290 x 100% = 290; x 80% = 232; x 55% = 159.50 -> 159 (rounded down); x 20% = 58
    expect(r.pricesCents).toEqual({ A: 29_000, B: 23_200, C: 15_900, D: 5_800 });
  });

  it("matches calculateQuotePriceCents for every device and grade", async () => {
    const multipliers = await getGradeMultipliers(reportDb);
    for (const r of await getPriceReport(reportDb)) {
      for (const g of GRADES) {
        expect(r.pricesCents[g]).toBe(calculateQuotePriceCents(r.basePriceCents, multipliers[g]));
      }
    }
  });

  it("AC3: a price below the $5 minimum is 0 (recycle only)", async () => {
    const [device] = await reportDb.select().from(devices).where(eq(devices.model, "Pixel 7")).limit(1);
    await updateBasePrice(reportDb, { deviceId: device.id, basePriceDollars: 20, confirmed: true });
    const r = row(await getPriceReport(reportDb), "Pixel 7", 128);
    // 20 x 20% = $4 < $5
    expect(r.pricesCents.D).toBe(0);
    expect(r.pricesCents.A).toBe(2_000);
  });

  it("AC4: reflects a changed base price and a changed multiplier", async () => {
    const [device] = await reportDb.select().from(devices).where(eq(devices.model, "Galaxy S22")).limit(1);
    await updateBasePrice(reportDb, { deviceId: device.id, basePriceDollars: 200, confirmed: true });
    await updateGradeMultiplier(reportDb, { grade: "B", percent: 50 });
    const r = row(await getPriceReport(reportDb), "Galaxy S22", 128);
    expect(r.basePriceCents).toBe(20_000);
    expect(r.pricesCents.B).toBe(10_000); // 200 x 50%
    await updateGradeMultiplier(reportDb, { grade: "B", percent: 80 });
  });

  it("excludes inactive devices", async () => {
    await reportDb.update(devices).set({ active: false }).where(eq(devices.model, "Pixel 8"));
    const rows = await getPriceReport(reportDb);
    expect(rows.some((r) => r.model === "Pixel 8")).toBe(false);
  });

  it("AC7: returns no rows when there are no active devices", async () => {
    await reportDb.update(devices).set({ active: false });
    expect(await getPriceReport(reportDb)).toEqual([]);
  });
});
