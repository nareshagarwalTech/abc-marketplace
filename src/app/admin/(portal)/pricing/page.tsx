import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ShippedHere } from "../shipped-here";
import { getDb } from "@/db/client";
import { GRADES, GRADE_LABELS } from "@/domain/pricing";
import { requireAdmin } from "@/lib/auth";
import { deviceLabel, getGradeMultipliers, listAllDevices } from "@/server/catalog";
import { BasePriceForm, MultiplierForm } from "./pricing-forms";

export const metadata: Metadata = { title: "Pricing admin" };

export default function PricingAdminPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Trade-in pricing</h1>
        <p className="text-sm text-muted">Pricing Ops sets the base price per device and the multiplier per grade.</p>
        <p className="text-sm">
          <Link href="/admin/pricing/report" className="underline">
            Price report
          </Link>
        </p>
      </div>
      <Suspense fallback={null}>
        <ShippedHere screen="/admin/pricing" />
      </Suspense>
      <Suspense fallback={<p className="text-muted">Loading pricing…</p>}>
        <PricingTables />
      </Suspense>
    </div>
  );
}

async function PricingTables() {
  await connection();
  await requireAdmin();
  const db = await getDb();
  const [devices, multipliers] = await Promise.all([listAllDevices(db), getGradeMultipliers(db)]);

  return (
    <>
      <section className="space-y-3">
        <h2 className="text-lg font-medium">Grade multipliers</h2>
        <p className="text-sm text-muted">Percentage of the base price paid for each grade.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {GRADES.map((g) => (
            <MultiplierForm key={g} grade={g} label={GRADE_LABELS[g]} percent={(multipliers[g] ?? 0) / 100} />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Base prices (grade A)</h2>
        <div className="divide-y divide-line rounded-lg border border-line bg-surface">
          {devices.map((d) => (
            <BasePriceForm
              key={d.id}
              deviceId={d.id}
              label={deviceLabel(d)}
              active={d.active}
              basePriceDollars={d.basePriceCents / 100}
            />
          ))}
        </div>
      </section>
    </>
  );
}
