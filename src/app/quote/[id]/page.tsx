import type { Metadata } from "next";
import {
  ArrowRight,
  Banknote,
  CircleCheckBig,
  Clock,
  PackageCheck,
  Recycle,
  RotateCcw,
  ScanSearch,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { GRADE_LABELS, QUOTE_VALIDITY_DAYS, daysUntilExpiry, isQuoteExpired } from "@/domain/pricing";
import { formatCents, formatDate } from "@/lib/money";
import { deviceLabel } from "@/server/catalog";
import { getQuoteWithDevice } from "@/server/quotes";
import { AcceptForm } from "./accept-form";
import { CopyReference } from "./copy-reference";
import { PrintInvoiceButton } from "./print-invoice-button";

export const metadata: Metadata = { title: "Your quote" };

const NEXT_STEPS: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: PackageCheck,
    title: "Send it free",
    body: "Ship it free or drop it at a partner store before your quote expires.",
  },
  {
    icon: ScanSearch,
    title: "We inspect it",
    body: "If the condition is different, choose the new price or get your phone back free.",
  },
  { icon: Banknote, title: "Get paid", body: "Within 2 business days of inspection, by bank transfer or cheque." },
];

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
  const hasBonus = !recycleOnly && quote.promoCode !== null && (quote.promoBonusCents ?? 0) > 0;
  const daysLeft = daysUntilExpiry(quote.expiresAt);
  const accepted = quote.status !== "quoted";

  return (
    <>
      {accepted ? (
        <section aria-label="Invoice" className="hidden space-y-4 text-black print:block" data-testid="invoice">
          <h1 className="text-2xl font-extrabold">Trade-in invoice</h1>
          <dl className="space-y-1 text-base">
            <InvoiceRow label="Quote reference" value={quote.id} testId="invoice-reference" />
            <InvoiceRow label="Device" value={deviceLabel(device)} testId="invoice-device" />
            <InvoiceRow label="Grade" value={`${quote.grade} (${GRADE_LABELS[quote.grade]})`} testId="invoice-grade" />
            <InvoiceRow
              label="Date accepted"
              value={quote.acceptedAt ? formatDate(quote.acceptedAt) : ""}
              testId="invoice-accepted"
            />
            {hasBonus ? (
              <>
                <InvoiceRow
                  label="Price before bonus"
                  value={formatCents(quote.priceCents - (quote.promoBonusCents ?? 0))}
                  testId="invoice-base"
                />
                <InvoiceRow label="Promo code" value={quote.promoCode ?? ""} testId="invoice-promo-code" />
                <InvoiceRow
                  label="Bonus"
                  value={`+${formatCents(quote.promoBonusCents ?? 0)}`}
                  testId="invoice-bonus"
                />
              </>
            ) : null}
            <InvoiceRow
              label="Total"
              value={recycleOnly ? "Free recycling" : formatCents(quote.priceCents)}
              testId="invoice-total"
            />
          </dl>
        </section>
      ) : null}
      <div className={`space-y-8 ${accepted ? "print:hidden" : ""}`}>
        <div className="space-y-2">
          <p className={`badge ${accepted ? "bg-mint text-brand" : "bg-sun text-sun-ink"}`}>
            {accepted ? <CircleCheckBig size={14} aria-hidden="true" /> : <Clock size={14} aria-hidden="true" />}
            {accepted ? "Accepted" : expired ? "Expired" : `Locked for ${daysLeft} more days`}
          </p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{accepted ? "You're all set" : "Your quote"}</h1>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
          <div className="space-y-6">
            <div className="overflow-hidden rounded-3xl bg-brand-deep text-white shadow-lg" data-testid="quote-card">
              <div className="flex flex-wrap items-center gap-4 p-6 sm:p-8">
                <span className="flex size-16 items-center justify-center rounded-2xl bg-white/10" aria-hidden="true">
                  {recycleOnly ? <Recycle size={30} /> : <Smartphone size={30} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-white/75">
                    {deviceLabel(device)} · Grade {quote.grade} ({GRADE_LABELS[quote.grade]})
                  </p>
                  {recycleOnly ? (
                    <p className="font-display text-3xl font-extrabold" data-testid="quote-price">
                      Free recycling
                    </p>
                  ) : (
                    <p className="font-display text-5xl font-extrabold tabular-nums" data-testid="quote-price">
                      {formatCents(quote.priceCents)}
                    </p>
                  )}
                </div>
              </div>
              {hasBonus ? (
                <dl className="space-y-1 bg-white/10 px-6 py-4 text-sm sm:px-8" data-testid="quote-promo">
                  <div className="flex justify-between gap-4">
                    <dt>Promo code</dt>
                    <dd className="font-semibold" data-testid="quote-promo-code">
                      {quote.promoCode}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Bonus</dt>
                    <dd className="font-semibold tabular-nums" data-testid="quote-bonus">
                      +{formatCents(quote.promoBonusCents ?? 0)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Total</dt>
                    <dd className="font-semibold tabular-nums">{formatCents(quote.priceCents)}</dd>
                  </div>
                </dl>
              ) : null}
              <div className="space-y-2 bg-black/15 px-6 py-4 sm:px-8">
                <p className="text-sm" data-testid="quote-expiry">
                  {expired
                    ? `This quote expired on ${formatDate(quote.expiresAt)}.`
                    : `Valid until ${formatDate(quote.expiresAt)} (${daysLeft} days left).`}
                </p>
                {!expired ? (
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
                    <div
                      className="h-full rounded-full bg-[var(--sun)]"
                      style={{ width: `${Math.round((daysLeft / QUOTE_VALIDITY_DAYS) * 100)}%` }}
                    />
                  </div>
                ) : null}
                <CopyReference reference={quote.id} />
              </div>
            </div>

            {recycleOnly ? (
              <p className="card text-sm text-muted">
                This device is below our minimum payout, but we will recycle it responsibly for free.
              </p>
            ) : null}

            <section aria-labelledby="next-steps" className="space-y-4">
              <h2 id="next-steps" className="text-lg font-bold">
                What happens next
              </h2>
              <ol className="grid gap-3 sm:grid-cols-3">
                {NEXT_STEPS.map(({ icon: Icon, title, body }, i) => (
                  <li key={title} className="card space-y-2 p-5">
                    <span className="flex items-center gap-2">
                      <span className="icon-tile size-9" aria-hidden="true">
                        <Icon size={18} />
                      </span>
                      <span className="text-xs font-semibold text-muted">Step {i + 1}</span>
                    </span>
                    <h3 className="font-bold">{title}</h3>
                    <p className="text-sm text-muted">{body}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <div className="space-y-4 lg:sticky lg:top-24">
            {quote.status === "quoted" && !expired && !recycleOnly ? (
              <AcceptForm
                quoteId={quote.id}
                priceCents={quote.priceCents}
                promoCode={hasBonus ? quote.promoCode : null}
                promoBonusCents={hasBonus ? quote.promoBonusCents : null}
              />
            ) : null}
            {accepted ? (
              <div className="card space-y-3 border-brand/40 bg-mint" data-testid="accepted-card">
                <h2 className="flex items-center gap-2 font-bold">
                  <CircleCheckBig size={20} className="text-brand" aria-hidden="true" />
                  You accepted this quote
                </h2>
                <p className="text-sm">
                  Send your device within the quote window. We&apos;ll grade it and pay you by{" "}
                  {quote.payoutMethod === "cheque" ? "cheque" : "bank transfer"}.
                </p>
                <p className="text-sm text-muted">
                  Keep your quote reference: you&apos;ll need it with your email to track your trade-in.
                </p>
                <Link href="/track" className="btn w-full">
                  Track your trade-in <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <PrintInvoiceButton />
              </div>
            ) : null}
            {expired && !accepted ? (
              <div className="card space-y-2 text-sm">
                <h2 className="font-bold">This quote has expired</h2>
                <p className="text-muted">Prices change over time. Get a fresh quote in under a minute.</p>
              </div>
            ) : null}
            <Link href="/quote" className="btn-secondary w-full">
              <RotateCcw size={15} aria-hidden="true" /> Quote another device
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

function InvoiceRow({ label, value, testId }: { label: string; value: string; testId: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-black/20 py-1">
      <dt>{label}</dt>
      <dd className="font-semibold tabular-nums" data-testid={testId}>
        {value}
      </dd>
    </div>
  );
}
