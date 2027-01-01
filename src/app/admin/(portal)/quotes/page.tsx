import type { Metadata } from "next";
import { ClipboardList, SearchX, Search } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ShippedHere } from "../shipped-here";
import { GradeBadge, PageHeader, QuoteStatus } from "@/components/ui";
import { getDb } from "@/db/client";
import { isQuoteExpired } from "@/domain/pricing";
import { requireAdmin } from "@/lib/auth";
import { formatCents, formatDate } from "@/lib/money";
import { deviceLabel } from "@/server/catalog";
import { TRADE_IN_STATUSES, quoteSearch, searchQuotes } from "@/server/trade-ins";

export const metadata: Metadata = { title: "Quotes" };

export default function QuotesPage({ searchParams }: PageProps<"/admin/quotes">) {
  return (
    <div className="space-y-6">
      <PageHeader
        icon={ClipboardList}
        title="Quotes"
        description="Customer Support: find a customer's quote by email or reference."
      />
      <Suspense fallback={null}>
        <ShippedHere screen="/admin/quotes" />
      </Suspense>
      <Suspense fallback={<p className="text-muted-foreground">Loading quotes…</p>}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

async function Results({ searchParams }: Pick<PageProps<"/admin/quotes">, "searchParams">) {
  await connection();
  await requireAdmin();
  const sp = await searchParams;
  const filters = quoteSearch.parse({ q: first(sp.q), status: first(sp.status) });
  const rows = await searchQuotes(await getDb(), filters);

  return (
    <>
      <form method="get" className="card flex flex-wrap items-end gap-3 p-4" aria-label="Search quotes">
        <div>
          <label htmlFor="q" className="label">
            Email or reference
          </label>
          <input id="q" name="q" defaultValue={filters.q ?? ""} className="field" />
        </div>
        <div>
          <label htmlFor="status" className="label">
            Status
          </label>
          <select id="status" name="status" defaultValue={filters.status ?? ""} className="field">
            <option value="">Any status</option>
            {TRADE_IN_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="sui-btn sui-btn-primary">
          <Search size={15} aria-hidden="true" />
          Search
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="table-zebra w-full text-left text-sm">
          <caption className="sr-only">Quotes, newest first (up to 50)</caption>
          <thead className="table-head border-b border-border text-muted-foreground">
            <tr>
              {["Reference", "Device", "Grade", "Price", "Status", "Customer", "Created"].map((h) => (
                <th key={h} scope="col" className="px-3 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ quote, device }) => (
              <tr key={quote.id} className="border-b border-border last:border-0" data-testid="quote-row">
                <td className="px-3 py-2 font-mono text-xs">
                  <Link href={`/admin/quotes/${quote.id}`} className="text-primary underline">
                    {quote.id.slice(0, 8)}
                  </Link>
                </td>
                <td className="px-3 py-2">{deviceLabel(device)}</td>
                <td className="px-3 py-2">
                  <GradeBadge grade={quote.grade}>{quote.grade}</GradeBadge>
                </td>
                <td className="px-3 py-2 tabular-nums">{formatCents(quote.priceCents)}</td>
                <td className="px-3 py-2">
                  <QuoteStatus
                    status={quote.status === "quoted" && isQuoteExpired(quote.expiresAt) ? "expired" : quote.status}
                  />
                </td>
                <td className="px-3 py-2">{quote.customerEmail ?? "-"}</td>
                <td className="px-3 py-2 text-muted-foreground">{formatDate(quote.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 ? (
        <p className="flex items-center gap-2 text-muted-foreground">
          <SearchX size={16} aria-hidden="true" />
          No quotes match.
        </p>
      ) : null}
    </>
  );
}
