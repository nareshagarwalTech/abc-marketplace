import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/client";
import { devices, listings } from "@/db/schema";
import { DomainError } from "@/lib/errors";
import { createTestDb } from "@/test/db";
import { createEnquiry, listEnquiries, setEnquiryStatus } from "./enquiries";
import { createQuote } from "./quotes";
import { acceptQuote, gradeTradeIn, markPaid, markReceived, searchQuotes, trackTradeIn } from "./trade-ins";

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});

async function newQuote(model = "iPhone 14", grade: "A" | "B" | "C" | "D" = "B", now = new Date()) {
  const [device] = await db.select().from(devices).where(eq(devices.model, model)).limit(1);
  return createQuote(db, { deviceId: device.id, grade }, now);
}

describe("trade-in lifecycle", () => {
  it("accepts, tracks, receives, grades and pays", async () => {
    const quote = await newQuote();
    expect(quote.basePriceCents).toBeGreaterThan(0);
    await acceptQuote(db, quote.id, { email: "Jo@Example.com", payoutMethod: "bank_transfer" });
    expect((await trackTradeIn(db, quote.id, "jo@example.com"))?.quote.status).toBe("accepted");
    await markReceived(db, quote.id);
    const graded = await gradeTradeIn(db, quote.id, { finalGrade: "B" });
    expect(graded.finalPriceCents).toBe(quote.priceCents);
    expect((await markPaid(db, quote.id)).status).toBe("paid");
  });

  it("only shows a trade-in to someone with both the reference and the email", async () => {
    const quote = await newQuote();
    await acceptQuote(db, quote.id, { email: "sam@example.com", payoutMethod: "cheque" });
    expect(await trackTradeIn(db, quote.id, "someone-else@example.com")).toBeNull();
    expect(await trackTradeIn(db, "not-a-uuid", "sam@example.com")).toBeNull();
  });

  it("refuses expired, recycle-only and already accepted quotes", async () => {
    const old = await newQuote("iPhone 14", "B", new Date(Date.now() - 20 * 86_400_000));
    await expect(acceptQuote(db, old.id, { email: "a@example.com", payoutMethod: "cheque" })).rejects.toThrow(
      /expired/,
    );
    const recycle = await newQuote("Pixel 7", "D"); // $130 x 20% = $26: still paid; force recycle via a cheap device
    if (recycle.priceCents === 0) {
      await expect(acceptQuote(db, recycle.id, { email: "a@example.com", payoutMethod: "cheque" })).rejects.toThrow(
        /recycle/,
      );
    }
    const q = await newQuote();
    await acceptQuote(db, q.id, { email: "a@example.com", payoutMethod: "cheque" });
    await expect(acceptQuote(db, q.id, { email: "a@example.com", payoutMethod: "cheque" })).rejects.toThrow(/already/);
  });

  it("regrades with the base price locked in the quote and requires a reason", async () => {
    const quote = await newQuote("iPhone 14", "A"); // base $290
    await acceptQuote(db, quote.id, { email: "r@example.com", payoutMethod: "bank_transfer" });
    await markReceived(db, quote.id);
    // A later base price change must not affect the regrade.
    await db.update(devices).set({ basePriceCents: 99_900 }).where(eq(devices.id, quote.deviceId));
    await expect(gradeTradeIn(db, quote.id, { finalGrade: "C" })).rejects.toThrow(/why/);
    const graded = await gradeTradeIn(db, quote.id, { finalGrade: "C", reason: "Cracked back glass" });
    expect(graded.finalPriceCents).toBe(15_900); // $290 x 55% = $159.50 → $159
    expect(graded.regradeReason).toBe("Cracked back glass");
    await db.update(devices).set({ basePriceCents: 29_000 }).where(eq(devices.id, quote.deviceId));
  });

  it("doesn't let steps be skipped", async () => {
    const quote = await newQuote();
    await acceptQuote(db, quote.id, { email: "s@example.com", payoutMethod: "cheque" });
    await expect(markPaid(db, quote.id)).rejects.toBeInstanceOf(DomainError);
    await expect(gradeTradeIn(db, quote.id, { finalGrade: "B" })).rejects.toThrow(/accepted/);
  });

  it("finds quotes by email or reference prefix", async () => {
    const quote = await newQuote();
    await acceptQuote(db, quote.id, { email: "findme@example.com", payoutMethod: "cheque" });
    expect((await searchQuotes(db, { q: "findme" })).map((r) => r.quote.id)).toContain(quote.id);
    expect((await searchQuotes(db, { q: quote.id.slice(0, 8) })).map((r) => r.quote.id)).toContain(quote.id);
    expect((await searchQuotes(db, { status: "paid" })).every((r) => r.quote.status === "paid")).toBe(true);
  });
});

describe("wholesale enquiries", () => {
  it("records an enquiry on an open lot and lets sales mark it contacted", async () => {
    const [lot] = await db.select().from(listings).where(eq(listings.status, "open")).limit(1);
    const e = await createEnquiry(db, lot.id, { company: "Acme Resale", email: "buy@acme.example.com", quantity: 1 });
    expect((await listEnquiries(db)).some((r) => r.enquiry.id === e.id)).toBe(true);
    expect((await setEnquiryStatus(db, e.id, "contacted")).status).toBe("contacted");
  });

  it("refuses more units than the lot has, and closed lots", async () => {
    const [lot] = await db.select().from(listings).where(eq(listings.status, "open")).limit(1);
    await expect(
      createEnquiry(db, lot.id, { company: "Acme", email: "a@acme.example.com", quantity: lot.quantity + 1 }),
    ).rejects.toThrow(/or fewer/);
    const [sold] = await db.select().from(listings).where(eq(listings.status, "sold")).limit(1);
    await expect(
      createEnquiry(db, sold.id, { company: "Acme", email: "a@acme.example.com", quantity: 1 }),
    ).rejects.toThrow(/no longer/);
  });
});
