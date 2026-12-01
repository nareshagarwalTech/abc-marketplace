"use client";

import { useActionState } from "react";
import { GRADES, GRADE_LABELS } from "@/domain/pricing";
import { createQuoteAction, type QuoteFormState } from "./actions";

export function QuoteForm({ devices }: { devices: Array<{ id: number; label: string }> }) {
  const [state, formAction, pending] = useActionState<QuoteFormState, FormData>(createQuoteAction, {});

  return (
    <form action={formAction} className="card space-y-5" noValidate>
      <div>
        <label htmlFor="deviceId" className="label">
          Device
        </label>
        <select id="deviceId" name="deviceId" className="field" defaultValue="" required>
          <option value="" disabled>
            Choose your device
          </option>
          {devices.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="label">Condition</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {GRADES.map((g) => (
            <label
              key={g}
              className="flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 text-sm"
            >
              <input type="radio" name="grade" value={g} required />
              <span>
                <strong>Grade {g}</strong> — {GRADE_LABELS[g]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}

      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Calculating…" : "Get my price"}
      </button>
    </form>
  );
}
