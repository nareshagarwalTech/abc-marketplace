import type { Metadata } from "next";
import { ArrowLeft, FileText } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { GradeBadge, PageHeader, QuoteStatus } from "@/components/ui";
import { getDb } from "@/db/client";
import { isQuoteExpired } from "@/domain/pricing";
import { requireAdmin } from "@/lib/auth";
import { formatCents, formatDate } from "@/lib/money";
import { deviceLabel } from "@/server/catalog";
import { getQuoteWithDevice } from "@/server/quotes";

export const metadata: Metadata = { title: "Quote" };

export default function QuoteAdminPage({ params }: PageProps<"/admin/quotes/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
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
  const fields: Array<[string, ReactNode]> = [
    ["Reference", quote.id],
    ["Device", deviceLabel(device)],
    ["Quoted grade", <GradeBadge key="g" grade={quote.grade} />],
    ["Quoted price", formatCents(quote.priceCents)],
    ["Status", <QuoteStatus key="s" status={expired ? "expired" : quote.status} />],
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
      <PageHeader
        icon={FileText}
        title={`Quote ${quote.id.slice(0, 8)}`}
        actions={<QuoteStatus status={expired ? "expired" : quote.status} />}
      />
      <dl className="card grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[180px_1fr]">
        {fields.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="break-all">{v}</dd>
          </div>
        ))}
      </dl>
      <Link href="/admin/quotes" className="sui-btn sui-btn-outline">
        <ArrowLeft size={15} aria-hidden="true" />
        Back to quotes
      </Link>
    </div>
  );
}
