import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { buildOpenListingsCsv, listingFilters } from "@/server/listings";

/** CSV download of the open lots, filtered like the wholesale page. Public, like the page itself. */
export async function GET(request: NextRequest) {
  await connection();
  const params = request.nextUrl.searchParams;
  // Invalid filter values are ignored, as on the page.
  const filters = listingFilters.parse({
    brand: params.get("brand") ?? undefined,
    grade: params.get("grade") ?? undefined,
  });
  const csv = await buildOpenListingsCsv(await getDb(), filters);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="open-lots.csv"',
      "Cache-Control": "no-store",
    },
  });
}
