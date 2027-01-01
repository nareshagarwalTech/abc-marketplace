import type { Metadata } from "next";
import { ChartColumn, Percent, Smartphone, Tags } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ShippedHere } from "../shipped-here";
import { GRADE_ICON, PageHeader, SectionHeading } from "@/components/ui";
import { getDb } from "@/db/client";
import { GRADES, GRADE_LABELS } from "@/domain/pricing";
import { requireAdmin } from "@/lib/auth";
import { deviceLabel, getGradeMultipliers, listAllDevices, listGradeMultiplierRows } from "@/server/catalog";
import { LastChanged } from "./last-changed";
import { BasePriceForm, MultiplierForm } from "./pricing-forms";

export const metadata: Metadata = { title: "Pricing admin" };

export default function PricingAdminPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        icon={Tags}
        title="Trade-in pricing"
        description="Pricing Ops sets the base price per device and the multiplier per grade."
        actions={
          <Link href="/admin/pricing/report" className="sui-btn sui-btn-outline">
            <ChartColumn size={15} aria-hidden="true" />
            Price report
          </Link>
        }
      />
      <Suspense fallback={null}>
        <ShippedHere screen="/admin/pricing" />
      </Suspense>
      <Suspense fallback={<p className="text-muted-foreground">Loading pricing…</p>}>
        <PricingTables />
      </Suspense>
    </div>
  );
}

async function PricingTables() {
  await connection();
  await requireAdmin();
  const db = await getDb();
  const [devices, multipliers, multiplierRows] = await Promise.all([
    listAllDevices(db),
    getGradeMultipliers(db),
    listGradeMultiplierRows(db),
  ]);
  const updatedAtByGrade = new Map(multiplierRows.map((r) => [r.grade, r.updatedAt]));

  return (
    <>
      <section className="space-y-3">
        <SectionHeading icon={Percent}>Grade multipliers</SectionHeading>
        <p className="text-sm text-muted-foreground">Percentage of the base price paid for each grade.</p>
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Grade multipliers and when each was last changed</caption>
            <thead className="table-head text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="px-4 py-2 font-medium">
                  Grade
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Multiplier
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Last changed
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {GRADES.map((g) => {
                const Icon = GRADE_ICON[g];
                return (
                  <tr key={g}>
                    <th scope="row" className="px-4 py-2 font-normal">
                      <label htmlFor={`mult-${g}`} className="inline-flex items-center gap-2">
                        <span className={`grade-chip grade-${g}`} aria-hidden="true">
                          <Icon size={12} />
                        </span>
                        <strong>Grade {g}</strong> — {GRADE_LABELS[g]}
                      </label>
                    </th>
                    <td className="px-4 py-2">
                      <MultiplierForm grade={g} percent={(multipliers[g] ?? 0) / 100} />
                    </td>
                    <td className="px-4 py-2">
                      <LastChanged updatedAt={updatedAtByGrade.get(g)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
            Times are shown in US Central time.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <SectionHeading icon={Smartphone}>Base prices (grade A)</SectionHeading>
        <div className="divide-y divide-border rounded-xl border border-border bg-card">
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
