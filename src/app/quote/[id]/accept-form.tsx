"use client";

import { ArrowRight, Landmark, Mail } from "lucide-react";
import { useActionState } from "react";
import { formatCents } from "@/lib/money";
import { acceptQuoteAction, type AcceptState } from "../actions";

const PAYOUTS = [
  { value: "bank_transfer", label: "Bank transfer", note: "Straight to your account", icon: Landmark },
  { value: "cheque", label: "Cheque", note: "Posted to you", icon: Mail },
] as const;

export function AcceptForm({
  quoteId,
  priceCents,
  promoCode,
  promoBonusCents,
}: {
  quoteId: string;
  priceCents: number;
  promoCode: string | null;
  promoBonusCents: number | null;
}) {
  const [state, formAction, pending] = useActionState<AcceptState, FormData>(acceptQuoteAction, {});
  if (state.accepted) return null; // the page re-renders with the accepted state
  return (
    <form action={formAction} className="card space-y-5 shadow-lg" aria-labelledby="accept-heading">
      <div className="space-y-1">
        <h2 id="accept-heading" className="text-lg font-bold">
          Accept this price
        </h2>
        <p className="text-sm text-muted-foreground">It takes a few seconds. You can track your trade-in afterwards.</p>
      </div>
      <p className="text-sm" data-testid="accept-price">
        You&apos;re accepting <strong className="tabular-nums">{formatCents(priceCents)}</strong>
        {promoCode && promoBonusCents ? (
          <span data-testid="accept-promo">
            {" "}
            including a {formatCents(promoBonusCents)} bonus with code {promoCode}
          </span>
        ) : null}
        .
      </p>
      <input type="hidden" name="quoteId" value={quoteId} />
      <div>
        <label htmlFor="email" className="label">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="email" className="field" required />
        <p className="mt-1 text-xs text-muted-foreground">
          We use it to send updates and to let you track your trade-in.
        </p>
      </div>
      <fieldset>
        <legend className="label">How would you like to be paid?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {PAYOUTS.map(({ value, label, note, icon: Icon }) => (
            <label
              key={value}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 text-sm transition-colors hover:border-primary/50 has-[:checked]:border-primary has-[:checked]:bg-primary-soft"
            >
              <input
                type="radio"
                name="payoutMethod"
                value={value}
                defaultChecked={value === "bank_transfer"}
                className="accent-[var(--primary)]"
              />
              <Icon size={18} className="shrink-0 text-primary" aria-hidden="true" />
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="block text-xs text-muted-foreground">{note}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <button type="submit" className="sui-btn sui-btn-primary sui-btn-lg w-full" disabled={pending}>
        {pending ? "Accepting…" : "Accept and send my device"}
        {pending ? null : <ArrowRight size={18} aria-hidden="true" />}
      </button>
    </form>
  );
}
