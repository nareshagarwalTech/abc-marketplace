import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { GRADES } from "@/domain/pricing";
import { formatCents } from "@/lib/money";
import { deviceLabel } from "@/server/catalog";
import { isNewListing, listBrands, listingFilters, searchOpenListings } from "@/server/listings";

export const metadata: Metadata = { title: "Wholesale lots" };

export default function ListingsPage({ searchParams }: PageProps<"/listings">) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Wholesale lots</h1>
      <p className="text-sm text-muted">Graded devices sold in lots to business buyers. Prices are per unit.</p>
      <Suspense fallback={<p className="text-muted">Loading lots…</p>}>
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
      <form method="get" className="flex flex-wrap items-end gap-3" aria-label="Filter lots">
        <div>
          <label htmlFor="brand" className="label">
            Brand
          </label>
          <select id="brand" name="brand" defaultValue={filters.brand ?? ""} className="field">
            <option value="">All brands</option>
            {brands.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="grade" className="label">
            Grade
          </label>
          <select id="grade" name="grade" defaultValue={filters.grade ?? ""} className="field">
            <option value="">All grades</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                Grade {g}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn">
          Apply
        </button>
        {/* A plain link to the route handler: it exports exactly the filters shown above. */}
        <a
          href={csvQuery ? `/api/listings/csv?${csvQuery}` : "/api/listings/csv"}
          download="open-lots.csv"
          className="btn btn-secondary"
        >
          Download CSV
        </a>
      </form>

      {rows.length === 0 ? (
        <p className="text-muted">No open lots match these filters.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Open wholesale lots</caption>
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">
                  Device
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Grade
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  Quantity
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  Unit price
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  <span className="sr-only">Enquire</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ listing, device }) => (
                <tr key={listing.id} className="border-b border-line last:border-0" data-testid="listing-row">
                  <td className="px-4 py-2">
                    {deviceLabel(device)}
                    {isNewListing(listing.createdAt, now) && (
                      <span
                        data-testid="new-badge"
                        className="ml-2 rounded-full border border-brand px-2 py-0.5 text-xs font-semibold text-brand"
                      >
                        New
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2">{listing.grade}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{listing.quantity}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatCents(listing.unitPriceCents)}</td>
                  <td className="px-4 py-2 text-right">
                    <Link href={`/listings/${listing.id}/enquire`} className="text-brand underline">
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

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value || undefined;
}
