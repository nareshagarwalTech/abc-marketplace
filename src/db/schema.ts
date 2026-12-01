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
  },
  (t) => [index("quotes_device_idx").on(t.deviceId)],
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

export type Device = typeof devices.$inferSelect;
export type Quote = typeof quotes.$inferSelect;
export type Listing = typeof listings.$inferSelect;
