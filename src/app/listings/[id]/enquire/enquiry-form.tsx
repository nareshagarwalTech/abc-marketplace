"use client";

import { CircleCheck, Send } from "lucide-react";
import { useActionState } from "react";
import { enquireAction, type EnquiryState } from "../../actions";

export function EnquiryForm({ listingId, max }: { listingId: number; max: number }) {
  const [state, formAction, pending] = useActionState<EnquiryState, FormData>(enquireAction, {});
  if (state.sent) {
    return (
      <p role="status" className="card flex items-start gap-3 text-sm">
        <CircleCheck size={20} className="shrink-0 text-primary" aria-hidden="true" />
        Thanks, we&apos;ve got your enquiry. Our wholesale team will be in touch.
      </p>
    );
  }
  return (
    <form action={formAction} className="card space-y-4">
      <input type="hidden" name="listingId" value={listingId} />
      <div>
        <label htmlFor="company" className="label">
          Company
        </label>
        <input id="company" name="company" autoComplete="organization" className="field" required />
      </div>
      <div>
        <label htmlFor="email" className="label">
          Work email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" className="field" required />
      </div>
      <div>
        <label htmlFor="quantity" className="label">
          Units wanted (up to {max})
        </label>
        <input id="quantity" name="quantity" type="number" min={1} max={max} className="field" required />
      </div>
      <div>
        <label htmlFor="message" className="label">
          Message (optional)
        </label>
        <textarea id="message" name="message" rows={3} className="field" />
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <button type="submit" className="sui-btn sui-btn-primary" disabled={pending}>
        <Send size={15} aria-hidden="true" />
        {pending ? "Sending…" : "Send enquiry"}
      </button>
    </form>
  );
}
