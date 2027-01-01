import type { Metadata } from "next";
import {
  AlertTriangle,
  Banknote,
  Boxes,
  ClipboardList,
  Hourglass,
  Percent,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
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
        <p className="text-sm text-muted-foreground">
          How ABC Co is doing: trade-ins coming in, money going out, stock to sell.
        </p>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">Loading numbers…</p>}>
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
          icon={ClipboardList}
          trendUp={trend >= 0}
          label="Quotes, last 7 days"
          value={String(m.quotesLast7)}
          note={`${trend >= 0 ? "+" : ""}${pct(trend)} vs the week before`}
        />
        <Tile
          icon={Percent}
          label="Acceptance rate, 30 days"
          value={pct(m.acceptanceRate30)}
          note="Quotes the customer accepted"
        />
        <Tile
          icon={Banknote}
          label="Paid out, 30 days"
          value={formatCents(m.paidOut30Cents)}
          note={`Average ${formatCents(m.averagePayout30Cents)} per trade-in`}
        />
        <Tile
          icon={Boxes}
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
          <h2 id="pipeline" className="flex items-center gap-2 font-medium">
            <Hourglass size={16} className="text-primary" aria-hidden="true" />
            Trade-ins in progress
          </h2>
          <dl className="space-y-2 text-sm">
            <Row label="Accepted, waiting for the device" value={m.pipeline.accepted} />
            <Row label="Received, waiting for grading" value={m.pipeline.received} />
            <Row label="Graded, waiting for payout" value={m.pipeline.graded} />
          </dl>
          <p className="text-xs text-muted-foreground">Regraded on inspection (30 days): {pct(m.regradeRate30)}</p>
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
                <span className="tabular-nums text-muted-foreground">{d.count}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="card space-y-3" aria-labelledby="attention">
          <h2 id="attention" className="flex items-center gap-2 font-medium">
            <AlertTriangle size={16} className="text-destructive" aria-hidden="true" />
            Needs attention
          </h2>
          <dl className="space-y-2 text-sm">
            <Row label="Received over 2 days ago, not graded" value={m.needsAttention.receivedNotGraded} alert />
            <Row label="Graded over 2 days ago, not paid" value={m.needsAttention.gradedNotPaid} alert />
            <Row label="New wholesale enquiries" value={m.newEnquiries} alert />
          </dl>
        </section>
      </div>
    </>
  );
}

function Tile({
  icon: Icon,
  label,
  value,
  note,
  trendUp,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  note: string;
  trendUp?: boolean;
}) {
  const Trend = trendUp === undefined ? null : trendUp ? TrendingUp : TrendingDown;
  return (
    <div className="card flex gap-3 p-4" data-testid="kpi">
      <span className="icon-tile" aria-hidden="true">
        <Icon size={20} />
      </span>
      <div className="min-w-0 space-y-1">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          {Trend ? (
            <Trend size={13} className={trendUp ? "text-primary" : "text-destructive"} aria-hidden="true" />
          ) : null}
          {note}
        </p>
      </div>
    </div>
  );
}

/** With `alert`, a non-zero count is shown as a red badge so the work that is late stands out. */
function Row({ label, value, alert = false }: { label: string; value: number; alert?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt>{label}</dt>
      <dd
        className={`font-medium tabular-nums ${
          alert && value > 0 ? "min-w-7 rounded-full bg-destructive/10 px-2 py-0.5 text-center text-destructive" : ""
        }`}
      >
        {value}
      </dd>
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
            <rect key={d.day} x={i * bar + 1} y={h - bh} width={bar - 2} height={bh} rx={2} className="fill-primary" />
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
