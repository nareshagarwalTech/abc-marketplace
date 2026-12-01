"use client";

import { useActionState } from "react";
import { acceptQuoteAction, type AcceptState } from "../actions";

export function AcceptForm({ quoteId }: { quoteId: string }) {
  const [state, formAction, pending] = useActionState<AcceptState, FormData>(acceptQuoteAction, {});
  if (state.accepted) return null; // the page re-renders with the accepted state
  return (
    <form action={formAction} className="card space-y-4" aria-labelledby="accept-heading">
      <h2 id="accept-heading" className="font-medium">
        Accept this price
      </h2>
      <input type="hidden" name="quoteId" value={quoteId} />
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" className="field" required />
        <p className="mt-1 text-xs text-muted">We use it to send updates and to let you track your trade-in.</p>
      </div>
      <fieldset>
        <legend className="label">How would you like to be paid?</legend>
        <div className="space-y-1 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" name="payoutMethod" value="bank_transfer" defaultChecked /> Bank transfer
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="payoutMethod" value="cheque" /> Cheque
          </label>
        </div>
      </fieldset>
      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Accepting…" : "Accept and send my device"}
      </button>
    </form>
  );
}
