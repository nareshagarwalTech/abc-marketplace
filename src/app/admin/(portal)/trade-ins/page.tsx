import type { Metadata } from "next";
import { Banknote, PackageOpen, ScanSearch, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ShippedHere } from "../shipped-here";
import { getDb } from "@/db/client";
import { requireAdmin } from "@/lib/auth";
import { formatCents, formatDate } from "@/lib/money";
import { deviceLabel } from "@/server/catalog";
import { listTradeInsInProgress } from "@/server/trade-ins";
import { GradeForm, StepButton } from "../row-actions";

export const metadata: Metadata = { title: "Trade-ins" };

export default function TradeInsPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Trade-ins</h1>
        <p className="text-sm text-muted-foreground">
          Operations: book devices in, grade them, release payment. Oldest first.
        </p>
      </div>
      <Suspense fallback={null}>
        <ShippedHere screen="/admin/trade-ins" />
      </Suspense>
      <Suspense fallback={<p className="text-muted-foreground">Loading trade-ins…</p>}>
        <Queues />
      </Suspense>
    </div>
  );
}

async function Queues() {
  await connection();
  await requireAdmin();
  const rows = await listTradeInsInProgress(await getDb());
  const section = (status: "accepted" | "received" | "graded") => rows.filter((r) => r.quote.status === status);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Column icon={PackageOpen} title="Waiting for the device" count={section("accepted").length}>
        {section("accepted").map(({ quote, device }) => (
          <Card
            key={quote.id}
            id={quote.id}
            device={deviceLabel(device)}
            meta={`Accepted ${formatDate(quote.acceptedAt!)} · ${formatCents(quote.priceCents)}`}
          >
            <StepButton action="received" id={quote.id} label="Mark received" />
          </Card>
        ))}
      </Column>
      <Column icon={ScanSearch} title="Received, to grade" count={section("received").length}>
        {section("received").map(({ quote, device }) => (
          <Card
            key={quote.id}
            id={quote.id}
            device={deviceLabel(device)}
            meta={`Quoted grade ${quote.grade} · ${formatCents(quote.priceCents)}`}
          >
            <GradeForm id={quote.id} quotedGrade={quote.grade} device={deviceLabel(device)} />
          </Card>
        ))}
      </Column>
      <Column icon={Banknote} title="Graded, to pay" count={section("graded").length}>
        {section("graded").map(({ quote, device }) => (
          <Card
            key={quote.id}
            id={quote.id}
            device={deviceLabel(device)}
            meta={`Grade ${quote.finalGrade}${quote.finalGrade !== quote.grade ? ` (quoted ${quote.grade})` : ""} · ${formatCents(quote.finalPriceCents ?? 0)} by ${quote.payoutMethod === "cheque" ? "cheque" : "bank"}`}
          >
            <StepButton action="paid" id={quote.id} label="Mark paid" />
          </Card>
        ))}
      </Column>
    </div>
  );
}

function Column({
  icon: Icon,
  title,
  count,
  children,
}: {
  icon: LucideIcon;
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title} className="space-y-2 rounded-xl border border-border bg-background/60 p-2">
      <h2 className="flex items-center gap-2 px-1 font-medium">
        <span className="icon-tile size-7" aria-hidden="true">
          <Icon size={15} />
        </span>
        {title} <span className="text-sm text-muted-foreground">({count})</span>
      </h2>
      <ul className="max-h-[70vh] space-y-2 overflow-y-auto pr-1">{children}</ul>
    </section>
  );
}

function Card({ id, device, meta, children }: { id: string; device: string; meta: string; children: React.ReactNode }) {
  return (
    <li className="card space-y-2 p-3 text-sm" data-testid="trade-in">
      <div>
        <Link href={`/admin/quotes/${id}`} className="font-medium hover:underline">
          {device}
        </Link>
        <p className="text-xs text-muted-foreground">{meta}</p>
      </div>
      {children}
    </li>
  );
}
