import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/** Cosmetic and functional condition of a device. Rules: kb/domain/grading.md */
export const gradeEnum = pgEnum("grade", ["A", "B", "C", "D"]);

export const listingStatusEnum = pgEnum("listing_status", ["open", "sold", "withdrawn"]);

/** Where an accepted trade-in is: kb/domain/trade-in-quotes.md ("Trade-in lifecycle"). */
export const tradeInStatusEnum = pgEnum("trade_in_status", ["quoted", "accepted", "received", "graded", "paid"]);

/** How the customer is paid: kb/domain/payouts.md */
export const payoutMethodEnum = pgEnum("payout_method", ["bank_transfer", "cheque"]);

export const enquiryStatusEnum = pgEnum("enquiry_status", ["new", "contacted", "closed"]);

/** Device models ABC Co will buy, with the base (grade A) trade-in price. */
export const devices = pgTable(
  "devices",
  {
    id: serial("id").primaryKey(),
    brand: text("brand").notNull(),
    model: text("model").notNull(),
    storageGb: integer("storage_gb").notNull(),
    basePriceCents: integer("base_price_cents").notNull(),
    active: boolean("active").notNull().default(true),
  },
  (t) => [uniqueIndex("devices_brand_model_storage_uq").on(t.brand, t.model, t.storageGb)],
);

/** Price multiplier per grade, in basis points (10000 = 100% of base price). */
export const gradeMultipliers = pgTable("grade_multipliers", {
  grade: gradeEnum("grade").primaryKey(),
  multiplierBps: integer("multiplier_bps").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** A consumer trade-in quote. Valid for a fixed number of days: kb/domain/trade-in-quotes.md */
export const quotes = pgTable(
  "quotes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    deviceId: integer("device_id")
      .notNull()
      .references(() => devices.id),
    grade: gradeEnum("grade").notNull(),
    priceCents: integer("price_cents").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    /** The device's base price when the quote was made; a regrade uses it (kb/domain/trade-in-quotes.md). */
    basePriceCents: integer("base_price_cents"),
    /** Promo code applied at creation (e.g. ABCFRIDAY) and its bonus; null when none. `priceCents` includes the bonus. */
    promoCode: text("promo_code"),
    promoBonusCents: integer("promo_bonus_cents"),
    /** Set when the customer accepts the quote; used by Support to find it and for the tracking page. */
    customerEmail: text("customer_email"),
    status: tradeInStatusEnum("status").notNull().default("quoted"),
    payoutMethod: payoutMethodEnum("payout_method"),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    receivedAt: timestamp("received_at", { withTimezone: true }),
    gradedAt: timestamp("graded_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    /** Grade found on inspection; differs from `grade` when the device is regraded. */
    finalGrade: gradeEnum("final_grade"),
    finalPriceCents: integer("final_price_cents"),
    regradeReason: text("regrade_reason"),
  },
  (t) => [
    index("quotes_device_idx").on(t.deviceId),
    index("quotes_status_idx").on(t.status),
    index("quotes_email_idx").on(t.customerEmail),
  ],
);

/** A wholesale lot of graded devices offered to business buyers. */
export const listings = pgTable(
  "listings",
  {
    id: serial("id").primaryKey(),
    deviceId: integer("device_id")
      .notNull()
      .references(() => devices.id),
    grade: gradeEnum("grade").notNull(),
    quantity: integer("quantity").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    status: listingStatusEnum("status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("listings_status_idx").on(t.status)],
);

/** A business buyer asking about a wholesale lot (buyers can't check out online; sales follows up). */
export const listingEnquiries = pgTable(
  "listing_enquiries",
  {
    id: serial("id").primaryKey(),
    listingId: integer("listing_id")
      .notNull()
      .references(() => listings.id),
    company: text("company").notNull(),
    email: text("email").notNull(),
    quantity: integer("quantity").notNull(),
    message: text("message"),
    status: enquiryStatusEnum("status").notNull().default("new"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("listing_enquiries_status_idx").on(t.status)],
);

export type Device = typeof devices.$inferSelect;
export type ListingEnquiry = typeof listingEnquiries.$inferSelect;
export type Quote = typeof quotes.$inferSelect;
export type Listing = typeof listings.$inferSelect;
