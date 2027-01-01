import type { Metadata } from "next";
import { ArrowLeft, Clock, MessageSquareText, Package } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GradeBadge, PageHeader } from "@/components/ui";
import { getDb } from "@/db/client";
import { formatCents } from "@/lib/money";
import { deviceLabel } from "@/server/catalog";
import { getOpenLot } from "@/server/enquiries";
import { EnquiryForm } from "./enquiry-form";

export const metadata: Metadata = { title: "Enquire about a lot" };

export default function EnquirePage({ params }: PageProps<"/listings/[id]/enquire">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
      <Enquire params={params} />
    </Suspense>
  );
}

async function Enquire({ params }: Pick<PageProps<"/listings/[id]/enquire">, "params">) {
  await connection();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const row = await getOpenLot(await getDb(), id);
  if (!row) notFound();
  const { listing, device } = row;
  return (
    <div className="max-w-xl space-y-6">
      <PageHeader
        icon={MessageSquareText}
        title="Enquire about this lot"
        description={
          <span className="inline-flex items-center gap-1.5">
            <Clock size={14} aria-hidden="true" />
            Our wholesale team replies within one business day.
          </span>
        }
      />
      <section aria-label="The lot" className="card flex flex-wrap items-center gap-x-6 gap-y-2 p-4 text-sm">
        <span className="inline-flex items-center gap-2 font-medium">
          <Package size={16} className="text-primary" aria-hidden="true" />
          {deviceLabel(device)}
        </span>
        <GradeBadge grade={listing.grade}>Grade {listing.grade}</GradeBadge>
        <span className="text-muted-foreground">
          {listing.quantity} units at <strong className="text-foreground">{formatCents(listing.unitPriceCents)}</strong>{" "}
          each
        </span>
      </section>
      <EnquiryForm listingId={listing.id} max={listing.quantity} />
      <Link href="/listings" className="sui-btn sui-btn-outline">
        <ArrowLeft size={15} aria-hidden="true" />
        Back to lots
      </Link>
    </div>
  );
}
