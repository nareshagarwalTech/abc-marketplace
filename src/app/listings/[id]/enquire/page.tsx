import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { formatCents } from "@/lib/money";
import { deviceLabel } from "@/server/catalog";
import { getOpenLot } from "@/server/enquiries";
import { EnquiryForm } from "./enquiry-form";

export const metadata: Metadata = { title: "Enquire about a lot" };

export default function EnquirePage({ params }: PageProps<"/listings/[id]/enquire">) {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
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
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Enquire about this lot</h1>
        <p className="text-sm text-muted">
          {deviceLabel(device)} · Grade {listing.grade} · {listing.quantity} units at{" "}
          {formatCents(listing.unitPriceCents)} each
        </p>
        <p className="text-sm text-muted">Our wholesale team replies within one business day.</p>
      </div>
      <EnquiryForm listingId={listing.id} max={listing.quantity} />
      <Link href="/listings" className="btn-secondary">
        Back to lots
      </Link>
    </div>
  );
}
