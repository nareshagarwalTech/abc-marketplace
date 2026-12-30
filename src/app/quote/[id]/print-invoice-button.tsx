"use client";

import { Printer } from "lucide-react";

/** Opens the browser print dialog; print styles show only the invoice (features.quote-page). Changes no data. */
export function PrintInvoiceButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      data-testid="print-invoice"
      className="btn-secondary w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-[var(--brand)]"
    >
      <Printer size={16} aria-hidden="true" /> Print invoice
    </button>
  );
}
