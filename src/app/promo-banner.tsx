"use client";

import { useSyncExternalStore } from "react";
import { isPromoBannerActive, PROMO_BANNER_MESSAGE } from "@/domain/promo-banner";

const STORAGE_KEY = "abc-promo-banner-dismissed";
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => void listeners.delete(onChange);
}

/** "show" only when in the window and not dismissed. Server snapshot is "hide": nothing is baked into the HTML. */
function getSnapshot(): "show" | "hide" {
  let dismissed = false;
  try {
    dismissed = sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    // Storage blocked: the banner still works, it just comes back on the next page load.
  }
  return !dismissed && isPromoBannerActive(new Date()) ? "show" : "hide";
}

/** Black Friday banner (kb/features/promo-banner.md). Dismissal lasts for the browser session (sessionStorage). */
export function PromoBanner() {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => "hide" as const);
  if (state === "hide") return null;

  function dismiss() {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // see getSnapshot
    }
    listeners.forEach((l) => l());
    // The banner is removed, so move focus to the next focusable element: the logo link in the header.
    document.querySelector<HTMLElement>("header a")?.focus();
  }

  return (
    <div data-testid="promo-banner" className="bg-primary text-primary-foreground">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 text-sm">
        <p>{PROMO_BANNER_MESSAGE}</p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss Black Friday banner"
          className="shrink-0 rounded-full border border-background/60 px-3 py-1 text-xs font-semibold hover:bg-muted/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
