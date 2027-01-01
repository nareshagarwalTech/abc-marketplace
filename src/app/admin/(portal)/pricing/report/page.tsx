import type { Metadata } from "next";
import { ArrowLeft, ChartColumn, Recycle } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { GRADE_ICON, PageHeader } from "@/components/ui";
import { getDb } from "@/db/client";
import { GRADES, GRADE_LABELS } from "@/domain/pricing";
import { requireAdmin } from "@/lib/auth";
import { formatCents } from "@/lib/money";
import { getPriceReport } from "@/server/pricing-admin";

export const metadata: Metadata = { title: "Price report" };

export default function PriceReportPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        icon={ChartColumn}
        title="Price report"
        description="What customers are offered for each active device at each grade, using the current base prices and grade multipliers."
        actions={
          <Link href="/admin/pricing" className="sui-btn sui-btn-outline">
            <ArrowLeft size={15} aria-hidden="true" />
            Back to pricing admin
          </Link>
        }
      />
      <Suspense fallback={<p className="text-muted-foreground">Loading report…</p>}>
        <PriceReport />
      </Suspense>
    </div>
  );
}

async function PriceReport() {
  await connection();
  await requireAdmin();
  const rows = await getPriceReport(await getDb());

  if (rows.length === 0) {
    return <p className="text-muted-foreground">There are no active devices to report on.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="table-zebra w-full text-left text-sm" data-testid="price-report">
        <caption className="sr-only">Base price and price offered per grade for each active device</caption>
        <thead className="table-head text-muted-foreground">
          <tr className="border-b border-border">
            <th scope="col" className="px-4 py-2">
              Brand
            </th>
            <th scope="col" className="px-4 py-2">
              Model
            </th>
            <th scope="col" className="px-4 py-2">
              Storage
            </th>
            <th scope="col" className="px-4 py-2">
              Base price
            </th>
            {GRADES.map((g) => {
              const Icon = GRADE_ICON[g];
              return (
                <th key={g} scope="col" className="px-4 py-2">
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <span className={`grade-chip grade-${g}`} aria-hidden="true">
                      <Icon size={12} />
                    </span>
                    Grade {g}
                  </span>
                  <span className="sr-only"> ({GRADE_LABELS[g]})</span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((r) => (
            <tr key={r.id} data-testid="price-report-row">
              <td className="px-4 py-2">{r.brand}</td>
              <th scope="row" className="px-4 py-2 font-normal">
                {r.model}
              </th>
              <td className="px-4 py-2">{r.storageGb}GB</td>
              <td className="px-4 py-2 font-medium tabular-nums">{formatCents(r.basePriceCents)}</td>
              {GRADES.map((g) => (
                <td key={g} className="px-4 py-2 tabular-nums">
                  {r.pricesCents[g] === 0 ? (
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Recycle size={13} aria-hidden="true" />
                      Recycle only
                    </span>
                  ) : (
                    formatCents(r.pricesCents[g])
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
