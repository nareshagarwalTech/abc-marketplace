"use client";

import { Calculator, Sparkles, Smartphone, SmartphoneNfc, Wrench, type LucideIcon } from "lucide-react";
import { useActionState } from "react";
import { GRADES, GRADE_LABELS } from "@/domain/pricing";
import { createQuoteAction, type QuoteFormState } from "./actions";

const GRADE_ICON: Record<string, LucideIcon> = { A: Sparkles, B: Smartphone, C: SmartphoneNfc, D: Wrench };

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
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-line px-3 py-2.5 text-sm transition-colors hover:border-brand/50 has-[:checked]:border-brand has-[:checked]:bg-brand/5"
            >
              <input type="radio" name="grade" value={g} required className="accent-[var(--brand)]" />
              <span className="icon-tile size-8" aria-hidden="true">
                {(() => {
                  const Icon = GRADE_ICON[g] ?? Smartphone;
                  return <Icon size={16} />;
                })()}
              </span>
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
        <Calculator size={16} aria-hidden="true" />
        {pending ? "Calculating…" : "Get my price"}
      </button>
    </form>
  );
}
