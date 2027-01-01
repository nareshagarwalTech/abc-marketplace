"use client";

import { Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const COPIED_VISIBLE_MS = 2000;

/** Quote reference with a Copy button (features.quote-page). The status region is always rendered so screen readers announce "Copied". */
export function CopyReference({ reference }: { reference: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(reference);
    } catch {
      // Blocked or unsupported: stay silent; the reference remains visible and selectable.
      return;
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_VISIBLE_MS);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="font-mono text-xs text-primary-foreground" data-testid="quote-reference">
        Quote reference: {reference}
      </p>
      <button
        type="button"
        onClick={copy}
        data-testid="copy-quote-reference"
        className="inline-flex items-center gap-1 rounded-full border border-primary-foreground/40 px-3 py-1 text-xs font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-[var(--primary)]"
      >
        <Copy size={12} aria-hidden="true" /> Copy
        <span className="sr-only"> quote reference</span>
      </button>
      <span role="status" className="text-xs text-primary-foreground" data-testid="copy-status">
        {copied ? "Copied" : ""}
      </span>
    </div>
  );
}
