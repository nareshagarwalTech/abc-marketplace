import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { requireAdmin } from "@/lib/auth";
import { formatCents } from "@/lib/money";
import { getDashboardMetrics, type DashboardMetrics } from "@/server/dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted">How ABC Co is doing: trade-ins coming in, money going out, stock to sell.</p>
      </div>
      <Suspense fallback={<p className="text-muted">Loading numbers…</p>}>
        <Metrics />
      </Suspense>
    </div>
  );
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

async function Metrics() {
  await connection();
  await requireAdmin();
  const m = await getDashboardMetrics(await getDb());
  const trend = m.quotesPrev7 ? (m.quotesLast7 - m.quotesPrev7) / m.quotesPrev7 : 0;

  return (
    <>
      <section aria-label="Key numbers" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile
          label="Quotes, last 7 days"
          value={String(m.quotesLast7)}
          note={`${trend >= 0 ? "+" : ""}${pct(trend)} vs the week before`}
        />
        <Tile label="Acceptance rate, 30 days" value={pct(m.acceptanceRate30)} note="Quotes the customer accepted" />
        <Tile
          label="Paid out, 30 days"
          value={formatCents(m.paidOut30Cents)}
          note={`Average ${formatCents(m.averagePayout30Cents)} per trade-in`}
        />
        <Tile
          label="Open wholesale stock"
          value={formatCents(m.stockValueCents)}
          note={`${m.openLots} lots · ${m.newEnquiries} new enquiries`}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card space-y-3 lg:col-span-2" aria-labelledby="daily-quotes">
          <h2 id="daily-quotes" className="font-medium">
            Quotes per day, last 30 days
          </h2>
          <QuotesChart data={m.dailyQuotes} />
        </section>
        <section className="card space-y-3" aria-labelledby="pipeline">
          <h2 id="pipeline" className="font-medium">
            Trade-ins in progress
          </h2>
          <dl className="space-y-2 text-sm">
            <Row label="Accepted, waiting for the device" value={m.pipeline.accepted} />
            <Row label="Received, waiting for grading" value={m.pipeline.received} />
            <Row label="Graded, waiting for payout" value={m.pipeline.graded} />
          </dl>
          <p className="text-xs text-muted">Regraded on inspection (30 days): {pct(m.regradeRate30)}</p>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card space-y-3" aria-labelledby="top-devices">
          <h2 id="top-devices" className="font-medium">
            Most quoted devices, 30 days
          </h2>
          <ol className="space-y-1 text-sm">
            {m.topDevices.map((d) => (
              <li key={d.label} className="flex justify-between">
                <span>{d.label}</span>
                <span className="tabular-nums text-muted">{d.count}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="card space-y-3" aria-labelledby="attention">
          <h2 id="attention" className="font-medium">
            Needs attention
          </h2>
          <dl className="space-y-2 text-sm">
            <Row label="Received over 2 days ago, not graded" value={m.needsAttention.receivedNotGraded} />
            <Row label="Graded over 2 days ago, not paid" value={m.needsAttention.gradedNotPaid} />
            <Row label="New wholesale enquiries" value={m.newEnquiries} />
          </dl>
        </section>
      </div>
    </>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="card space-y-1 p-4" data-testid="kpi">
      <p className="text-sm text-muted">{label}</p>
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted">{note}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

/** Simple bar chart as inline SVG; the numbers are also in an accessible table for screen readers. */
function QuotesChart({ data }: { data: DashboardMetrics["dailyQuotes"] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const w = 600;
  const h = 120;
  const bar = w / data.length;
  return (
    <>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-32 w-full" aria-hidden="true">
        {data.map((d, i) => {
          const bh = Math.max(1, (d.count / max) * (h - 4));
          return (
            <rect key={d.day} x={i * bar + 1} y={h - bh} width={bar - 2} height={bh} rx={2} className="fill-brand" />
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>Quotes per day</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Quotes</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.day}>
              <td>{d.day}</td>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
