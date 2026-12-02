import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { GRADES, GRADE_LABELS } from "@/domain/pricing";
import { requireAdmin } from "@/lib/auth";
import { formatCents } from "@/lib/money";
import { getPriceReport } from "@/server/pricing-admin";

export const metadata: Metadata = { title: "Price report" };

export default function PriceReportPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Price report</h1>
        <p className="text-sm text-muted">
          What customers are offered for each active device at each grade, using the current base prices and grade
          multipliers.
        </p>
        <Link href="/admin/pricing" className="text-sm underline">
          Back to pricing admin
        </Link>
      </div>
      <Suspense fallback={<p className="text-muted">Loading report…</p>}>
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
    return <p className="text-muted">There are no active devices to report on.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="w-full text-left text-sm" data-testid="price-report">
        <caption className="sr-only">Base price and price offered per grade for each active device</caption>
        <thead>
          <tr className="border-b border-line">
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
            {GRADES.map((g) => (
              <th key={g} scope="col" className="px-4 py-2">
                Grade {g}
                <span className="sr-only"> ({GRADE_LABELS[g]})</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.id} data-testid="price-report-row">
              <td className="px-4 py-2">{r.brand}</td>
              <th scope="row" className="px-4 py-2 font-normal">
                {r.model}
              </th>
              <td className="px-4 py-2">{r.storageGb}GB</td>
              <td className="px-4 py-2">{formatCents(r.basePriceCents)}</td>
              {GRADES.map((g) => (
                <td key={g} className="px-4 py-2">
                  {r.pricesCents[g] === 0 ? "Recycle only" : formatCents(r.pricesCents[g])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
