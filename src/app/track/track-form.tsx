"use client";

import { Banknote, Check, ClipboardCheck, PackageOpen, ScanSearch, Search, type LucideIcon } from "lucide-react";
import { useActionState } from "react";
import { formatCents } from "@/lib/money";
import { trackAction, type TrackState } from "../quote/actions";

const STATUS_TEXT: Record<string, string> = {
  accepted: "We're waiting for your device.",
  received: "Your device has arrived. We'll grade it soon.",
  graded: "Your device has been graded. Payment is on its way.",
  paid: "You've been paid. Thank you!",
};

const STEP_ICON: Record<string, LucideIcon> = {
  Accepted: ClipboardCheck,
  Received: PackageOpen,
  Graded: ScanSearch,
  Paid: Banknote,
};

export function TrackForm() {
  const [state, formAction, pending] = useActionState<TrackState, FormData>(trackAction, {});
  const r = state.result;
  return (
    <div className="space-y-6">
      <form action={formAction} className="card space-y-4">
        <div>
          <label htmlFor="reference" className="label">
            Quote reference
          </label>
          <input id="reference" name="reference" className="field font-mono" required />
        </div>
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input id="email" name="email" type="email" autoComplete="email" className="field" required />
        </div>
        {state.error ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        ) : null}
        <button type="submit" className="sui-btn sui-btn-primary" disabled={pending}>
          <Search size={16} aria-hidden="true" />
          {pending ? "Looking…" : "Track"}
        </button>
      </form>

      {r ? (
        <section className="card space-y-4" aria-labelledby="status-heading" data-testid="tracking">
          <div>
            <h2 id="status-heading" className="font-medium">
              {r.device}
            </h2>
            <p className="text-sm">{STATUS_TEXT[r.status] ?? r.status}</p>
          </div>
          <ol className="grid grid-cols-4 text-center text-xs" aria-label="Progress">
            {r.steps.map((s, i) => {
              const Icon = STEP_ICON[s.label] ?? Check;
              const done = Boolean(s.at);
              // The next step after the last done one is where the trade-in is now (unless it is all done).
              const current = !done && (i === 0 || Boolean(r.steps[i - 1].at));
              return (
                <li key={s.label} className="relative flex flex-col items-center gap-1.5 px-1">
                  {i > 0 ? (
                    <span
                      className={`absolute right-1/2 top-5 h-0.5 w-full -translate-y-1/2 ${done ? "bg-primary" : "bg-border"}`}
                      aria-hidden="true"
                    />
                  ) : null}
                  <span
                    className={`relative z-10 inline-flex size-10 items-center justify-center rounded-full border-2 ${
                      done
                        ? "border-primary bg-primary text-primary-foreground"
                        : current
                          ? "step-current border-primary bg-card text-primary"
                          : "border-border bg-card text-muted-foreground"
                    }`}
                    aria-hidden="true"
                  >
                    {done ? <Check size={18} /> : <Icon size={18} />}
                  </span>
                  <span className={`block font-medium ${done || current ? "" : "text-muted-foreground"}`}>
                    {done ? (
                      <span className="sr-only">Done: </span>
                    ) : current ? (
                      <span className="sr-only">Now: </span>
                    ) : null}
                    {s.label}
                  </span>
                  <span className="block text-muted-foreground">{s.at ?? (current ? "In progress" : "Not yet")}</span>
                </li>
              );
            })}
          </ol>
          <p className="text-sm">
            Quoted {formatCents(r.priceCents)}
            {r.finalPriceCents !== null && r.finalPriceCents !== r.priceCents ? (
              <>
                {" "}
                · after inspection <strong>{formatCents(r.finalPriceCents)}</strong>
                {r.regradeReason ? ` (${r.regradeReason})` : ""}
              </>
            ) : null}
            {" · "}paid by {r.payoutMethod === "cheque" ? "cheque" : "bank transfer"}
          </p>
        </section>
      ) : null}
    </div>
  );
}
