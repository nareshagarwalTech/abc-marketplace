"use client";

import { useActionState, useId, useState } from "react";
import { sendFeedbackAction, type FeedbackFormState } from "./feedback-actions";

const KINDS = [
  { value: "idea", label: "An idea" },
  { value: "problem", label: "A problem" },
  { value: "other", label: "Something else" },
] as const;

/**
 * "Send feedback" on every customer page (the layout hides it on the staff portal). A plain form, no chatbot: the product team reads
 * every message. See kb/features/feedback-button.md.
 */
export function FeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);
  const panelId = useId();

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
      {open ? (
        <section
          id={panelId}
          aria-labelledby={`${panelId}-title`}
          className="card w-[min(22rem,calc(100vw-2rem))] space-y-3 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            <h2 id={`${panelId}-title`} className="text-base font-semibold">
              Send feedback
            </h2>
            <button
              type="button"
              className="text-sm text-muted-foreground hover:underline"
              onClick={() => setOpen(false)}
            >
              Close
            </button>
          </div>
          {/* The panel only renders after a click, so the browser's location is available here. */}
          <FeedbackForm key={round} page={window.location.pathname} onAgain={() => setRound((r) => r + 1)} />
        </section>
      ) : null}
      <button
        type="button"
        className="sui-btn sui-btn-primary shadow-lg"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? "Hide feedback" : "Send feedback"}
      </button>
    </div>
  );
}

function FeedbackForm({ page, onAgain }: { page: string; onAgain: () => void }) {
  const [state, formAction, pending] = useActionState<FeedbackFormState, FormData>(sendFeedbackAction, {});

  if (state.sent) {
    return (
      <div className="space-y-3">
        <p role="status" className="text-sm">
          Thank you. Your feedback goes straight to our product team, who read every message.
        </p>
        <button type="button" className="sui-btn sui-btn-outline" onClick={onAgain}>
          Send more feedback
        </button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-3" noValidate>
      <input type="hidden" name="page" value={page} />
      <fieldset>
        <legend className="label">What is it?</legend>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <label
              key={k.value}
              className="flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-sm"
            >
              <input type="radio" name="kind" value={k.value} defaultChecked={k.value === "idea"} />
              {k.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="feedback-text" className="label">
          Your feedback
        </label>
        <textarea
          id="feedback-text"
          name="text"
          rows={4}
          maxLength={2000}
          required
          className="field"
          placeholder="What would make ABC Co better for you?"
        />
      </div>
      <div>
        <label htmlFor="feedback-email" className="label">
          Email (optional, only if you&apos;d like a reply)
        </label>
        <input id="feedback-email" name="email" type="email" autoComplete="email" className="field" />
      </div>
      <p className="text-xs text-muted-foreground">Please don&apos;t include card numbers or passwords.</p>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <button type="submit" className="sui-btn sui-btn-primary" disabled={pending}>
        {pending ? "Sending…" : "Send feedback"}
      </button>
    </form>
  );
}
