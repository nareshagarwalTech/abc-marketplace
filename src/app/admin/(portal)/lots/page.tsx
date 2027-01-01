import type { Metadata } from "next";
import { Boxes, Inbox, Package } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";
import { ShippedHere } from "../shipped-here";
import { EnquiryStatus, GradeBadge, LotStatus, PageHeader, SectionHeading } from "@/components/ui";
import { getDb } from "@/db/client";
import { requireAdmin } from "@/lib/auth";
import { formatCents, formatDate } from "@/lib/money";
import { deviceLabel } from "@/server/catalog";
import { listAllLots, listEnquiries } from "@/server/enquiries";
import { StepButton } from "../row-actions";

export const metadata: Metadata = { title: "Wholesale lots" };

export default function LotsAdminPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        icon={Boxes}
        title="Wholesale lots"
        description="Wholesale Sales: buyer enquiries to follow up, and every lot we list."
      />
      <Suspense fallback={null}>
        <ShippedHere screen="/admin/lots" />
      </Suspense>
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <Content />
      </Suspense>
    </div>
  );
}

const th = "px-3 py-2 font-medium";
const td = "px-3 py-2";

async function Content() {
  await connection();
  await requireAdmin();
  const db = await getDb();
  const [enquiries, lots] = await Promise.all([listEnquiries(db), listAllLots(db)]);

  return (
    <>
      <section className="space-y-2" aria-labelledby="enquiries">
        <SectionHeading id="enquiries" icon={Inbox}>
          Buyer enquiries
        </SectionHeading>
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="table-zebra w-full text-left text-sm">
            <caption className="sr-only">Buyer enquiries, newest first</caption>
            <thead className="table-head border-b border-border text-muted-foreground">
              <tr>
                {["Company", "Lot", "Units", "Message", "Received", "Status", ""].map((h, i) => (
                  <th key={i} scope="col" className={th}>
                    {h || <span className="sr-only">Action</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {enquiries.map(({ enquiry, listing, device }) => (
                <tr key={enquiry.id} className="border-b border-border last:border-0" data-testid="enquiry-row">
                  <td className={td}>
                    {enquiry.company}
                    <span className="block text-xs text-muted-foreground">{enquiry.email}</span>
                  </td>
                  <td className={td}>
                    <span className="inline-flex items-center gap-2">
                      {deviceLabel(device)}
                      <GradeBadge grade={listing.grade}>{listing.grade}</GradeBadge>
                    </span>
                  </td>
                  <td className={`${td} tabular-nums`}>{enquiry.quantity}</td>
                  <td className={`${td} text-muted-foreground`}>{enquiry.message ?? "-"}</td>
                  <td className={`${td} text-muted-foreground`}>{formatDate(enquiry.createdAt)}</td>
                  <td className={td}>
                    <EnquiryStatus status={enquiry.status} />
                  </td>
                  <td className={td}>
                    {enquiry.status === "new" ? (
                      <StepButton
                        action="enquiry"
                        id={enquiry.id}
                        label="Mark contacted"
                        values={{ status: "contacted" }}
                      />
                    ) : enquiry.status === "contacted" ? (
                      <StepButton action="enquiry" id={enquiry.id} label="Close" values={{ status: "closed" }} />
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="lots">
        <SectionHeading id="lots" icon={Package}>
          All lots
        </SectionHeading>
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="table-zebra w-full text-left text-sm">
            <caption className="sr-only">All wholesale lots, newest first</caption>
            <thead className="table-head border-b border-border text-muted-foreground">
              <tr>
                {["Device", "Grade", "Units", "Unit price", "Listed", "Status", ""].map((h, i) => (
                  <th key={i} scope="col" className={th}>
                    {h || <span className="sr-only">Action</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lots.map(({ listing, device }) => (
                <tr key={listing.id} className="border-b border-border last:border-0" data-testid="lot-row">
                  <td className={td}>{deviceLabel(device)}</td>
                  <td className={td}>
                    <GradeBadge grade={listing.grade}>{listing.grade}</GradeBadge>
                  </td>
                  <td className={`${td} tabular-nums`}>{listing.quantity}</td>
                  <td className={`${td} tabular-nums`}>{formatCents(listing.unitPriceCents)}</td>
                  <td className={`${td} text-muted-foreground`}>{formatDate(listing.createdAt)}</td>
                  <td className={td}>
                    <LotStatus status={listing.status} />
                  </td>
                  <td className={td}>
                    {listing.status === "open" ? (
                      <StepButton action="lot" id={listing.id} label="Mark sold" values={{ status: "sold" }} />
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
