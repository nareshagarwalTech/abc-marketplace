import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { devices } from "@/db/schema";
import { SEED_DEVICES } from "@/db/seed";
import { DomainError } from "@/lib/errors";
import { createTestDb } from "@/test/db";
import { getGradeMultipliers, listActiveDevices } from "./catalog";
import { searchOpenListings } from "./listings";
import { updateBasePrice, updateGradeMultiplier } from "./pricing-admin";
import { createQuote, getQuoteWithDevice } from "./quotes";

let db: Db;

beforeAll(async () => {
  db = await createTestDb();
});

describe("catalog", () => {
  it("lists the seeded active devices", async () => {
    expect(await listActiveDevices(db)).toHaveLength(SEED_DEVICES.length);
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

  it("updates a grade multiplier as a percentage", async () => {
    await updateGradeMultiplier(db, { grade: "C", percent: 50 });
    expect((await getGradeMultipliers(db)).C).toBe(5_000);
  });
});
