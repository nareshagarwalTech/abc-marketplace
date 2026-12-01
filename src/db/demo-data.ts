import { inArray, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { calculateQuotePriceCents, GRADES, quoteExpiresAt, type Grade } from "@/domain/pricing";
import * as schema from "./schema";
import { devices, gradeMultipliers, listingEnquiries, listings, quotes } from "./schema";

type AnyDb = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * A believable small business for demos: more devices, 90 days of customer quotes moving through the trade-in
 * lifecycle, more wholesale lots, and buyer enquiries. Synthetic and deterministic (fixed random seed); dates are
 * relative to `now` so the dashboard always looks current. Emails use the reserved example.com domain.
 *
 * Runs once per database: skipped when any enquiry exists. Never touches the base seed rows the tests rely on.
 */
export const DEMO_DEVICES = [
  { brand: "Apple", model: "iPhone SE", storageGb: 64, basePriceCents: 9000 },
  { brand: "Apple", model: "iPhone 12", storageGb: 64, basePriceCents: 14000 },
  { brand: "Apple", model: "iPhone 12", storageGb: 128, basePriceCents: 16000 },
  { brand: "Apple", model: "iPhone 15 Pro", storageGb: 128, basePriceCents: 52000 },
  { brand: "Apple", model: "iPhone 15 Pro", storageGb: 256, basePriceCents: 57000 },
  { brand: "Apple", model: "iPhone 16", storageGb: 128, basePriceCents: 50000 },
  { brand: "Apple", model: "iPhone 16", storageGb: 256, basePriceCents: 55000 },
  { brand: "Samsung", model: "Galaxy S21", storageGb: 128, basePriceCents: 11000 },
  { brand: "Samsung", model: "Galaxy S24", storageGb: 128, basePriceCents: 36000 },
  { brand: "Samsung", model: "Galaxy S24", storageGb: 256, basePriceCents: 40000 },
  { brand: "Samsung", model: "Galaxy A54", storageGb: 128, basePriceCents: 12000 },
  { brand: "Samsung", model: "Galaxy Z Flip5", storageGb: 256, basePriceCents: 34000 },
  { brand: "Google", model: "Pixel 6", storageGb: 128, basePriceCents: 9000 },
  { brand: "Google", model: "Pixel 8 Pro", storageGb: 128, basePriceCents: 33000 },
  { brand: "Google", model: "Pixel 9", storageGb: 128, basePriceCents: 38000 },
  { brand: "Google", model: "Pixel 9", storageGb: 256, basePriceCents: 42000 },
  { brand: "Motorola", model: "Edge 40", storageGb: 256, basePriceCents: 15000 },
  { brand: "Motorola", model: "Moto G84", storageGb: 256, basePriceCents: 8000 },
  { brand: "OnePlus", model: "OnePlus 11", storageGb: 128, basePriceCents: 20000 },
  { brand: "OnePlus", model: "OnePlus 11", storageGb: 256, basePriceCents: 23000 },
  { brand: "OnePlus", model: "OnePlus 12", storageGb: 256, basePriceCents: 31000 },
] as const;

const COMPANIES = [
  "Northwind Mobile",
  "Bluefin Devices",
  "Harbor Refurb Co",
  "Summit Wireless",
  "Kestrel Trading",
  "Lakeside Phones",
  "Copperline Resale",
  "Tidewater Electronics",
];

const REGRADE_REASONS: Partial<Record<Grade, string[]>> = {
  B: ["Light scratches on the screen", "Small dent on the frame"],
  C: ["Battery health below 80%", "Deep scratches on the screen", "Cracked back glass"],
  D: ["Screen cracked", "Face ID not working", "Does not power on"],
};

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

/** Small seeded PRNG (mulberry32): same seed, same business, every time. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted<T>(random: () => number, items: Array<[T, number]>): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = random() * total;
  for (const [item, w] of items) {
    if ((r -= w) < 0) return item;
  }
  return items[items.length - 1][0];
}

export async function seedDemoData(
  db: AnyDb,
  now: Date = new Date(),
  options: { quotes?: number } = {},
): Promise<void> {
  const [{ count: enquiryCount }] = await db.select({ count: sql<number>`count(*)::int` }).from(listingEnquiries);
  if (enquiryCount > 0) return;

  const random = rng(20261201);
  await db
    .insert(devices)
    .values([...DEMO_DEVICES])
    .onConflictDoNothing();
  const allDevices = await db.select().from(devices);
  const multipliers = Object.fromEntries(
    (await db.select().from(gradeMultipliers)).map((m) => [m.grade, m.multiplierBps]),
  ) as Record<Grade, number>;
  const weighted: Array<[(typeof allDevices)[number], number]> = allDevices.map((d) => [
    d,
    d.brand === "Apple" ? 3 : d.brand === "Samsung" ? 2 : 1,
  ]);

  // ---- 90 days of quotes, some accepted and moving through the lifecycle ----
  const quoteRows: Array<typeof quotes.$inferInsert> = [];
  const total = options.quotes ?? 600;
  for (let i = 0; i < total; i++) {
    const device = pickWeighted(random, weighted);
    const grade = pickWeighted<Grade>(random, [
      ["A", 20],
      ["B", 40],
      ["C", 30],
      ["D", 10],
    ]);
    const createdAt = new Date(now.getTime() - Math.floor(random() * 90 * DAY));
    const priceCents = calculateQuotePriceCents(device.basePriceCents, multipliers[grade]);
    const row: typeof quotes.$inferInsert = {
      deviceId: device.id,
      grade,
      priceCents,
      basePriceCents: device.basePriceCents,
      createdAt,
      expiresAt: quoteExpiresAt(createdAt),
    };

    const ageDays = (now.getTime() - createdAt.getTime()) / DAY;
    const accepts = priceCents > 0 && random() < (ageDays > 14 ? 0.45 : 0.3);
    if (accepts) {
      const acceptedAt = new Date(createdAt.getTime() + Math.floor(random() * Math.min(ageDays, 3) * DAY));
      const steps = [
        acceptedAt,
        new Date(acceptedAt.getTime() + (2 + random() * 4) * DAY),
        new Date(acceptedAt.getTime() + (3 + random() * 5) * DAY),
        new Date(acceptedAt.getTime() + (4 + random() * 6) * DAY),
      ].map((d) => (d.getTime() <= now.getTime() ? d : null));
      const regraded = steps[2] && random() < 0.15 && grade !== "D";
      const finalGrade = regraded ? GRADES[GRADES.indexOf(grade) + 1] : grade;
      Object.assign(row, {
        customerEmail: `customer${String(i + 1).padStart(3, "0")}@example.com`,
        payoutMethod: random() < 0.8 ? "bank_transfer" : "cheque",
        acceptedAt: steps[0],
        receivedAt: steps[1],
        gradedAt: steps[2],
        paidAt: steps[3],
        status: steps[3] ? "paid" : steps[2] ? "graded" : steps[1] ? "received" : "accepted",
        ...(steps[2]
          ? {
              finalGrade,
              finalPriceCents: regraded
                ? calculateQuotePriceCents(device.basePriceCents, multipliers[finalGrade])
                : priceCents,
              regradeReason: regraded
                ? (REGRADE_REASONS[finalGrade]?.[Math.floor(random() * 2)] ?? "Condition worse than described")
                : null,
            }
          : {}),
      });
    }
    quoteRows.push(row);
  }
  for (let i = 0; i < quoteRows.length; i += 200) await db.insert(quotes).values(quoteRows.slice(i, i + 200));

  // ---- More wholesale lots, listed over the last 30 days (a few in the last 48 hours) ----
  const demoIds = allDevices.filter((d) =>
    DEMO_DEVICES.some((x) => x.brand === d.brand && x.model === d.model && x.storageGb === d.storageGb),
  );
  const lotRows: Array<typeof listings.$inferInsert> = [];
  for (let i = 0; i < 28; i++) {
    const device = demoIds[i % demoIds.length];
    const drawn = (["A", "B", "C", "D"] as const)[Math.floor(random() * 4)];
    // e2e/listings.spec.ts expects exactly one open Samsung grade B lot (the base seed's), so demo lots never add one.
    const grade = device.brand === "Samsung" && drawn === "B" ? "C" : drawn;
    const unit =
      Math.round((device.basePriceCents * (multipliers[grade] / 10_000) * (1.15 + random() * 0.2)) / 100) * 100 - 100;
    const hoursAgo = i < 4 ? Math.floor(random() * 40) + 2 : Math.floor(random() * 30 * 24);
    lotRows.push({
      deviceId: device.id,
      grade,
      quantity: [10, 15, 20, 25, 40, 60, 80, 120][Math.floor(random() * 8)],
      unitPriceCents: Math.max(1900, unit),
      status: i % 9 === 8 ? "sold" : i % 13 === 12 ? "withdrawn" : "open",
      createdAt: new Date(now.getTime() - hoursAgo * HOUR),
    });
  }
  const lots = await db
    .insert(listings)
    .values(lotRows)
    .returning({ id: listings.id, quantity: listings.quantity, status: listings.status });

  // ---- Buyer enquiries on open lots ----
  const open = lots.filter((l) => l.status === "open");
  await db.insert(listingEnquiries).values(
    Array.from({ length: 10 }, (_, i) => {
      const lot = open[(i * 3) % open.length];
      const company = COMPANIES[i % COMPANIES.length];
      return {
        listingId: lot.id,
        company,
        email: `buying@${company.toLowerCase().replace(/[^a-z]+/g, "")}.example.com`,
        quantity: Math.max(5, Math.round(lot.quantity * (0.25 + random() * 0.75))),
        message:
          i % 3 === 0
            ? "Can you hold these until Friday?"
            : i % 3 === 1
              ? "Is there a discount for the full lot?"
              : null,
        status: i < 6 ? ("new" as const) : ("contacted" as const),
        createdAt: new Date(now.getTime() - Math.floor(random() * 10 * DAY)),
      };
    }),
  );
}

/** Ids of demo devices, for tests. */
export async function demoDeviceIds(db: AnyDb): Promise<number[]> {
  const rows = await db
    .select({ id: devices.id })
    .from(devices)
    .where(
      inArray(
        devices.model,
        DEMO_DEVICES.map((d) => d.model),
      ),
    );
  return rows.map((r) => r.id);
}
