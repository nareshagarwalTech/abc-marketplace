"use client";

import { useActionState } from "react";
import { formatCents } from "@/lib/money";
import { trackAction, type TrackState } from "../quote/actions";

const STATUS_TEXT: Record<string, string> = {
  accepted: "We're waiting for your device.",
  received: "Your device has arrived. We'll grade it soon.",
  graded: "Your device has been graded. Payment is on its way.",
  paid: "You've been paid. Thank you!",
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
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        ) : null}
        <button type="submit" className="btn" disabled={pending}>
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
          <ol className="grid grid-cols-4 gap-2 text-center text-xs">
            {r.steps.map((s) => (
              <li key={s.label} className={`rounded-md border p-2 ${s.at ? "border-brand" : "border-line text-muted"}`}>
                <span className="block font-medium">
                  {s.at ? "✓ " : ""}
                  {s.label}
                </span>
                <span className="block">{s.at ?? "Not yet"}</span>
              </li>
            ))}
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
