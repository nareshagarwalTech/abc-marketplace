import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getEnv } from "@/lib/env";
import { formatDate } from "@/lib/money";
import { getShipped } from "@/server/shipped";

export const metadata: Metadata = { title: "What's new" };

export default function WhatsNewPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">What&apos;s new</h1>
        <p className="text-sm text-muted">
          Changes ABC Co staff asked for, built by Claude and approved and merged by our team.
        </p>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Shipped />
      </Suspense>
    </div>
  );
}

async function Shipped() {
  await connection();
  await requireAdmin();
  const { items, error } = await getShipped();
  if (error) return <p className="card text-sm text-muted">{error} Try again later.</p>;
  if (!items.length) return <p className="card text-sm text-muted">Nothing shipped yet.</p>;
  return (
    <ol className="space-y-3">
      {items.map((i) => (
        <li key={i.key ?? i.title} className="card space-y-1 p-4" data-testid="shipped-item">
          <p className="text-xs text-muted">
            <span className="font-mono">{i.key}</span>
            {i.mergedAt ? ` · shipped ${formatDate(new Date(i.mergedAt))}` : ""}
            {i.risk ? ` · ${i.risk} risk` : ""}
          </p>
          <h2 className="font-medium">{i.title}</h2>
          <p className="text-sm text-muted">
            Asked by {i.requestedBy}
            {i.approvedBy ? ` · story approved by ${i.approvedBy}` : ""}
            {i.planApprovedBy ? ` · plan approved by ${i.planApprovedBy}` : ""}
          </p>
          {i.pullRequest ? (
            <a href={i.pullRequest} className="text-sm text-brand underline">
              Pull request
            </a>
          ) : null}
        </li>
      ))}
      <li className="text-xs text-muted">
        Source: the Citizen Development console (
        <a className="underline" href={getEnv().CONSOLE_URL}>
          open
        </a>
        ).
      </li>
    </ol>
  );
}
