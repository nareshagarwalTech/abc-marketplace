import type { Metadata } from "next";
import { CalendarCheck, ExternalLink, GitPullRequest, Rocket, Sparkles, UserRound } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader, RiskPill } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getEnv } from "@/lib/env";
import { formatDate } from "@/lib/money";
import { getShipped } from "@/server/shipped";

export const metadata: Metadata = { title: "What's new" };

export default function WhatsNewPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        icon={Sparkles}
        title="What's new"
        description="Changes ABC Co staff asked for, built by Claude and approved and merged by our team."
      />
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <Shipped />
      </Suspense>
    </div>
  );
}

async function Shipped() {
  await connection();
  await requireAdmin();
  const { items, error } = await getShipped();
  if (error) return <p className="card text-sm text-muted-foreground">{error} Try again later.</p>;
  if (!items.length) return <p className="card text-sm text-muted-foreground">Nothing shipped yet.</p>;
  return (
    <ol className="space-y-3">
      {items.map((i) => (
        <li key={i.key ?? i.title} className="card flex gap-4 p-4" data-testid="shipped-item">
          <span className="icon-tile" aria-hidden="true">
            <Rocket size={18} />
          </span>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-mono">{i.key}</span>
              {i.mergedAt ? (
                <span className="inline-flex items-center gap-1">
                  <CalendarCheck size={12} aria-hidden="true" />
                  shipped {formatDate(new Date(i.mergedAt))}
                </span>
              ) : null}
              {i.risk ? <RiskPill risk={i.risk} /> : null}
            </p>
            <h2 className="font-medium">{i.title}</h2>
            <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
              <UserRound size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Asked by {i.requestedBy}
                {i.approvedBy ? ` · story approved by ${i.approvedBy}` : ""}
                {i.planApprovedBy ? ` · plan approved by ${i.planApprovedBy}` : ""}
              </span>
            </p>
            {i.pullRequest ? (
              <a href={i.pullRequest} className="inline-flex items-center gap-1.5 text-sm text-primary underline">
                <GitPullRequest size={14} aria-hidden="true" />
                Pull request
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </li>
      ))}
      <li className="text-xs text-muted-foreground">
        Source: the Citizen Development console (
        <a className="underline" href={getEnv().CONSOLE_URL}>
          open
        </a>
        ).
      </li>
    </ol>
  );
}
