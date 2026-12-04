import { and, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { devices, gradeMultipliers, quotes } from "@/db/schema";
import { GRADES, applyPromoBonus, calculateQuotePriceCents, isPromoCode, isQuoteExpired } from "@/domain/pricing";
import { DomainError } from "@/lib/errors";

/**
 * The trade-in lifecycle after a quote: accept → received → graded → paid (kb/domain/trade-in-quotes.md).
 * Each step checks the current status, so a step can't be skipped or repeated.
 */

const quoteId = z.uuid({ error: "That quote reference isn't valid." });

export const acceptQuoteInput = z.object({
  email: z.email({ error: "Enter an email address we can reach you on." }).max(200),
  payoutMethod: z.enum(["bank_transfer", "cheque"], { error: "Choose how you'd like to be paid." }),
});

export async function acceptQuote(db: Db, id: string, input: z.input<typeof acceptQuoteInput>, now: Date = new Date()) {
  const quote = await mustGet(db, id);
  const { email, payoutMethod } = acceptQuoteInput.parse(input);
  if (quote.status !== "quoted") throw new DomainError("ALREADY_ACCEPTED", "This quote has already been accepted.");
  if (isQuoteExpired(quote.expiresAt, now)) {
    throw new DomainError("QUOTE_EXPIRED", "This quote has expired. Please get a new quote.");
  }
  if (quote.priceCents === 0) {
    throw new DomainError("RECYCLE_ONLY", "This device is recycle only, so there is nothing to accept.");
  }
  const [updated] = await db
    .update(quotes)
    .set({ status: "accepted", customerEmail: email.toLowerCase(), payoutMethod, acceptedAt: now })
    .where(and(eq(quotes.id, quote.id), eq(quotes.status, "quoted")))
    .returning();
  return updated;
}

/** Customer tracking: needs both the reference and the email used to accept, so a reference alone reveals nothing. */
export async function trackTradeIn(db: Db, id: string, email: string) {
  if (!quoteId.safeParse(id).success) return null;
  const [row] = await db
    .select({ quote: quotes, device: devices })
    .from(quotes)
    .innerJoin(devices, eq(quotes.deviceId, devices.id))
    .where(and(eq(quotes.id, id), sql`lower(${quotes.customerEmail}) = ${email.trim().toLowerCase()}`));
  return row ?? null;
}

export async function markReceived(db: Db, id: string, now: Date = new Date()) {
  return step(db, id, "accepted", { status: "received", receivedAt: now });
}

export const gradeInput = z.object({
  finalGrade: z.enum(GRADES, { error: "Choose the inspected grade." }),
  reason: z.string().trim().max(200).optional(),
});

/** Inspection. A different grade reprices with the base price locked in the quote and needs a reason. */
export async function gradeTradeIn(db: Db, id: string, input: z.input<typeof gradeInput>, now: Date = new Date()) {
  const quote = await mustGet(db, id);
  const { finalGrade, reason } = gradeInput.parse(input);
  const regraded = finalGrade !== quote.grade;
  if (regraded && !reason) throw new DomainError("REASON_REQUIRED", "Say why the grade changed; the customer sees it.");

  let finalPriceCents = quote.priceCents;
  if (regraded) {
    const [multiplier] = await db.select().from(gradeMultipliers).where(eq(gradeMultipliers.grade, finalGrade));
    const [device] = await db.select().from(devices).where(eq(devices.id, quote.deviceId));
    const regradedPrice = calculateQuotePriceCents(
      quote.basePriceCents ?? device.basePriceCents,
      multiplier.multiplierBps,
    );
    // The bonus the customer got at quote time follows them to the regraded price (shared rule, kb: trade-in-quotes).
    const code = quote.promoCode !== null && isPromoCode(quote.promoCode) ? quote.promoCode : null;
    finalPriceCents = applyPromoBonus(regradedPrice, code).totalCents;
  }
  return step(db, id, "received", {
    status: "graded",
    gradedAt: now,
    finalGrade,
    finalPriceCents,
    regradeReason: regraded ? reason : null,
  });
}

export async function markPaid(db: Db, id: string, now: Date = new Date()) {
  return step(db, id, "graded", { status: "paid", paidAt: now });
}

async function step(
  db: Db,
  id: string,
  from: "accepted" | "received" | "graded",
  set: Partial<typeof quotes.$inferInsert>,
) {
  const quote = await mustGet(db, id);
  if (quote.status !== from) {
    throw new DomainError("WRONG_STEP", `This trade-in is ${quote.status}, so that step doesn't apply.`);
  }
  const [updated] = await db
    .update(quotes)
    .set(set)
    .where(and(eq(quotes.id, id), eq(quotes.status, from)))
    .returning();
  return updated;
}

async function mustGet(db: Db, id: string) {
  if (!quoteId.safeParse(id).success) throw new DomainError("QUOTE_NOT_FOUND", "We couldn't find that quote.");
  const [quote] = await db.select().from(quotes).where(eq(quotes.id, id));
  if (!quote) throw new DomainError("QUOTE_NOT_FOUND", "We couldn't find that quote.");
  return quote;
}

// ---------------------------------------------------------------------------- staff lists

export const TRADE_IN_STATUSES = ["quoted", "accepted", "received", "graded", "paid"] as const;
export type TradeInStatus = (typeof TRADE_IN_STATUSES)[number];

export const quoteSearch = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  status: z.enum(TRADE_IN_STATUSES).optional().catch(undefined),
});

/** Support's search: by quote reference (prefix) or customer email (contains), newest first. */
export async function searchQuotes(db: Db, filters: z.input<typeof quoteSearch> = {}, limit = 50) {
  const { q, status } = quoteSearch.parse(filters);
  const where: SQL[] = [];
  if (status) where.push(eq(quotes.status, status));
  if (q) {
    const term = q.toLowerCase();
    where.push(or(ilike(quotes.customerEmail, `%${term}%`), sql`${quotes.id}::text like ${`${term}%`}`)!);
  }
  return db
    .select({ quote: quotes, device: devices })
    .from(quotes)
    .innerJoin(devices, eq(quotes.deviceId, devices.id))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(quotes.createdAt))
    .limit(limit);
}

/** Operations' work queue: everything accepted but not yet paid, oldest first within each status. */
export async function listTradeInsInProgress(db: Db) {
  return db
    .select({ quote: quotes, device: devices })
    .from(quotes)
    .innerJoin(devices, eq(quotes.deviceId, devices.id))
    .where(inArray(quotes.status, ["accepted", "received", "graded"]))
    .orderBy(quotes.acceptedAt);
}
