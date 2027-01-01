import type { Metadata } from "next";
import { Boxes, Download, MessageSquareText, PackageCheck, PackageX, Sparkles } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { GradeBadge, PageHeader } from "@/components/ui";
import { formatCents } from "@/lib/money";
import { deviceLabel } from "@/server/catalog";
import { isNewListing, listBrands, listingFilters, searchOpenListings } from "@/server/listings";
import { FiltersForm } from "./filters-form";

export const metadata: Metadata = { title: "Wholesale lots" };

export default function ListingsPage({ searchParams }: PageProps<"/listings">) {
  return (
    <div className="space-y-6">
      <PageHeader
        icon={Boxes}
        title="Wholesale lots"
        description="Graded devices sold in lots to business buyers. Prices are per unit."
      />
      <Suspense fallback={<p className="text-muted-foreground">Loading lots…</p>}>
        <Listings searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Listings({ searchParams }: Pick<PageProps<"/listings">, "searchParams">) {
  await connection();
  const sp = await searchParams;
  const filters = listingFilters.parse({ brand: first(sp.brand), grade: first(sp.grade) });
  const db = await getDb();
  const [rows, brands] = await Promise.all([searchOpenListings(db, filters), listBrands(db)]);
  const now = new Date();
  const csvQuery = new URLSearchParams(
    Object.entries(filters).filter((entry): entry is [string, string] => entry[1] !== undefined),
  ).toString();

  return (
    <>
      <FiltersForm brands={brands} brand={filters.brand ?? ""} grade={filters.grade ?? ""}>
        {/* A plain link to the route handler: it exports exactly the filters shown above. */}
        <a
          href={csvQuery ? `/api/listings/csv?${csvQuery}` : "/api/listings/csv"}
          download="open-lots.csv"
          className="sui-btn sui-btn-outline"
        >
          <Download size={15} aria-hidden="true" />
          Download CSV
        </a>
      </FiltersForm>

      {/*
        The live region stays mounted while filters change (the form navigates client-side), because screen
        readers announce text changes in an existing region, not a region that appears with its text.
      */}
      <div role="status" className="text-sm text-muted-foreground">
        {rows.length === 0 ? (
          <p className="card flex items-center gap-2">
            <PackageX size={16} aria-hidden="true" />
            No open lots match these filters.
          </p>
        ) : (
          <p className="flex items-center gap-2">
            <PackageCheck size={16} className="text-primary" aria-hidden="true" />
            <span data-testid="lot-count">{openLotsLabel(rows.length)}</span>
          </p>
        )}
      </div>
      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-[0_1px_2px_rgb(16_24_40/0.04)]">
          <table className="table-zebra w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Open wholesale lots</caption>
            <thead className="table-head border-b border-border text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  Device
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  Grade
                </th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">
                  Quantity
                </th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">
                  Unit price
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  <span className="sr-only">Enquire</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ listing, device }) => (
                <tr key={listing.id} className="border-b border-border last:border-0" data-testid="listing-row">
                  <td className="px-4 py-2.5 font-medium">
                    {deviceLabel(device)}
                    {isNewListing(listing.createdAt, now) && (
                      <span
                        data-testid="new-badge"
                        className="ml-2 inline-flex items-center gap-1 rounded-full border border-primary px-2 py-0.5 text-xs font-semibold text-primary"
                      >
                        <Sparkles size={11} aria-hidden="true" />
                        New
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <GradeBadge grade={listing.grade} />
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{listing.quantity}</td>
                  <td className="px-4 py-2.5 text-right font-medium tabular-nums">
                    {formatCents(listing.unitPriceCents)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Link href={`/listings/${listing.id}/enquire`} className="sui-btn sui-btn-outline py-1 text-xs">
                      <MessageSquareText size={13} aria-hidden="true" />
                      Enquire
                      <span className="sr-only">
                        {" "}
                        about {deviceLabel(device)} grade {listing.grade}
                      </span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function openLotsLabel(count: number): string {
  return `${count} open ${count === 1 ? "lot" : "lots"}`;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value || undefined;
}
