import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { GRADE_LABELS, daysUntilExpiry, isQuoteExpired } from "@/domain/pricing";
import { formatCents, formatDate } from "@/lib/money";
import { deviceLabel } from "@/server/catalog";
import { getQuoteWithDevice } from "@/server/quotes";
import { AcceptForm } from "./accept-form";

export const metadata: Metadata = { title: "Your quote" };

export default function QuoteDetailPage({ params }: PageProps<"/quote/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted">Loading your quote…</p>}>
      <QuoteDetail params={params} />
    </Suspense>
  );
}

async function QuoteDetail({ params }: Pick<PageProps<"/quote/[id]">, "params">) {
  await connection();
  const { id } = await params;
  const row = await getQuoteWithDevice(await getDb(), id);
  if (!row) notFound();

  const { quote, device } = row;
  const expired = isQuoteExpired(quote.expiresAt);
  const recycleOnly = quote.priceCents === 0;

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold">Your quote</h1>
      <div className="card space-y-3" data-testid="quote-card">
        <p className="text-sm text-muted">
          {deviceLabel(device)} · Grade {quote.grade} ({GRADE_LABELS[quote.grade]})
        </p>
        {recycleOnly ? (
          <p className="text-xl font-semibold" data-testid="quote-price">
            Free recycling
          </p>
        ) : (
          <p className="text-4xl font-semibold" data-testid="quote-price">
            {formatCents(quote.priceCents)}
          </p>
        )}
        {recycleOnly ? (
          <p className="text-sm text-muted">
            This device is below our minimum payout, but we will recycle it responsibly for free.
          </p>
        ) : null}
        <p className="text-sm" data-testid="quote-expiry">
          {expired
            ? `This quote expired on ${formatDate(quote.expiresAt)}.`
            : `Valid until ${formatDate(quote.expiresAt)} (${daysUntilExpiry(quote.expiresAt)} days left).`}
        </p>
        <p className="text-xs text-muted">Quote reference: {quote.id}</p>
      </div>
      {quote.status === "quoted" && !expired && !recycleOnly ? <AcceptForm quoteId={quote.id} /> : null}
      {quote.status !== "quoted" ? (
        <div className="card space-y-2" data-testid="accepted-card">
          <h2 className="font-medium">You accepted this quote</h2>
          <p className="text-sm">
            Send your device within the quote window. We&apos;ll grade it and pay you by{" "}
            {quote.payoutMethod === "cheque" ? "cheque" : "bank transfer"}.
          </p>
          <Link href="/track" className="text-sm text-brand underline">
            Track your trade-in
          </Link>
        </div>
      ) : null}
      <Link href="/quote" className="btn-secondary">
        Quote another device
      </Link>
    </div>
  );
}
