import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { GRADE_LABELS, isQuoteExpired } from "@/domain/pricing";
import { requireAdmin } from "@/lib/auth";
import { formatCents, formatDate } from "@/lib/money";
import { deviceLabel } from "@/server/catalog";
import { getQuoteWithDevice } from "@/server/quotes";

export const metadata: Metadata = { title: "Quote" };

export default function QuoteAdminPage({ params }: PageProps<"/admin/quotes/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: Pick<PageProps<"/admin/quotes/[id]">, "params">) {
  await connection();
  await requireAdmin();
  const row = await getQuoteWithDevice(await getDb(), (await params).id);
  if (!row) notFound();
  const { quote, device } = row;
  const expired = quote.status === "quoted" && isQuoteExpired(quote.expiresAt);
  const fields: Array<[string, string]> = [
    ["Reference", quote.id],
    ["Device", deviceLabel(device)],
    ["Quoted grade", `${quote.grade} (${GRADE_LABELS[quote.grade]})`],
    ["Quoted price", formatCents(quote.priceCents)],
    ["Status", expired ? "expired" : quote.status],
    ["Customer email", quote.customerEmail ?? "-"],
    ["Payout method", quote.payoutMethod === "cheque" ? "Cheque" : quote.payoutMethod ? "Bank transfer" : "-"],
    ["Created", formatDate(quote.createdAt)],
    ["Valid until", formatDate(quote.expiresAt)],
    ["Accepted", quote.acceptedAt ? formatDate(quote.acceptedAt) : "-"],
    ["Received", quote.receivedAt ? formatDate(quote.receivedAt) : "-"],
    ["Graded", quote.gradedAt ? `${formatDate(quote.gradedAt)}, grade ${quote.finalGrade}` : "-"],
    ["Final price", quote.finalPriceCents !== null ? formatCents(quote.finalPriceCents) : "-"],
    ["Regrade reason", quote.regradeReason ?? "-"],
    ["Paid", quote.paidAt ? formatDate(quote.paidAt) : "-"],
  ];
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Quote {quote.id.slice(0, 8)}</h1>
      <dl className="card grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[180px_1fr]">
        {fields.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd className="break-all">{v}</dd>
          </div>
        ))}
      </dl>
      <Link href="/admin/quotes" className="btn-secondary">
        Back to quotes
      </Link>
    </div>
  );
}
