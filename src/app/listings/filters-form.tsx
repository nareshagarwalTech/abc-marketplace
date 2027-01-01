"use client";

import { Filter } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent, ReactNode } from "react";
import { GRADES } from "@/domain/pricing";

/** children: extra controls after Apply (the CSV download link). */
type Props = { brands: string[]; brand: string; grade: string; children?: ReactNode };

/**
 * Still a GET form (works without JavaScript and keeps shareable URLs), but with JavaScript it navigates
 * client-side. That keeps the lot-count live region mounted so screen readers announce the new count.
 */
export function FiltersForm({ brands, brand, grade, children }: Props) {
  const router = useRouter();

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const key of ["brand", "grade"]) {
      const value = data.get(key);
      if (typeof value === "string" && value !== "") params.set(key, value);
    }
    const query = params.toString();
    router.push(query ? `/listings?${query}` : "/listings");
  }

  return (
    <form
      method="get"
      action="/listings"
      onSubmit={applyFilters}
      className="card flex flex-wrap items-end gap-3 p-4"
      aria-label="Filter lots"
    >
      <div>
        <label htmlFor="brand" className="label">
          Brand
        </label>
        <select id="brand" name="brand" key={`brand-${brand}-${grade}`} defaultValue={brand} className="field">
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
        <select id="grade" name="grade" key={`grade-${brand}-${grade}`} defaultValue={grade} className="field">
          <option value="">All grades</option>
          {GRADES.map((g) => (
            <option key={g} value={g}>
              Grade {g}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="sui-btn sui-btn-primary">
        <Filter size={15} aria-hidden="true" />
        Apply
      </button>
      {(brand !== "" || grade !== "") && (
        <Link href="/listings" className="sui-btn sui-btn-outline" data-testid="clear-filters">
          Clear filters
        </Link>
      )}
      {children}
    </form>
  );
}
