"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { PRICE_CONFIRMATION_THRESHOLD_PERCENT, type Grade } from "@/domain/pricing";
import { formatCents } from "@/lib/money";
import { updateBasePriceAction, updateMultiplierAction, type AdminFormState } from "../../actions";

function Status({ state }: { state: AdminFormState }) {
  if (state.error) {
    return (
      <span role="alert" className="text-xs text-danger">
        {state.error}
      </span>
    );
  }
  return state.ok ? (
    <span role="status" className="text-xs text-muted">
      {state.ok}
    </span>
  ) : null;
}

function describePercent(percent: number | undefined): string {
  if (percent === undefined) return "no percentage, the current price is $0.00";
  return `${percent > 0 ? "+" : ""}${percent}%`;
}

export function BasePriceForm(props: { deviceId: number; label: string; active: boolean; basePriceDollars: number }) {
  const [state, formAction, pending] = useActionState<AdminFormState, FormData>(updateBasePriceAction, {});
  // Controlled so the entered value survives the form reset React applies after an action (AC3).
  const [value, setValue] = useState(String(props.basePriceDollars));
  // Each submission returns a new state object, so a cancelled prompt never hides a later one.
  const [cancelledState, setCancelledState] = useState<AdminFormState | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = `base-${props.deviceId}`;
  const confirmId = `confirm-${props.deviceId}`;
  const confirm = state.confirm && state !== cancelledState ? state.confirm : undefined;

  useEffect(() => {
    if (confirm) dialogRef.current?.focus();
  }, [confirm]);

  function cancel() {
    setCancelledState(state);
    inputRef.current?.focus();
  }

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-3 px-4 py-2" data-testid="base-price-row">
      <input type="hidden" name="deviceId" value={props.deviceId} />
      <label htmlFor={inputId} className="min-w-56 flex-1 text-sm">
        {props.label}
        {props.active ? null : <span className="ml-2 text-xs text-muted">(inactive)</span>}
      </label>
      <span aria-hidden className="text-sm text-muted">
        $
      </span>
      <input
        ref={inputRef}
        id={inputId}
        name="basePriceDollars"
        type="number"
        min={0}
        step={1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        // Locked while confirming so the confirmed price is the one that was shown.
        readOnly={confirm !== undefined}
        className="field w-28"
      />
      <button type="submit" className="btn-secondary" disabled={pending}>
        Save
      </button>
      <Status state={state} />
      {confirm ? (
        <div
          ref={dialogRef}
          role="alertdialog"
          aria-labelledby={`${confirmId}-title`}
          aria-describedby={`${confirmId}-message`}
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === "Escape") cancel();
          }}
          className="card basis-full space-y-3 p-4"
          data-testid="price-confirm-dialog"
        >
          <p id={`${confirmId}-title`} className="font-medium">
            Confirm large price change
          </p>
          <p id={`${confirmId}-message`} className="text-sm">
            Change the base price of {props.label} from{" "}
            <strong data-testid="price-confirm-old">{formatCents(confirm.oldCents)}</strong> to{" "}
            <strong data-testid="price-confirm-new">{formatCents(confirm.newCents)}</strong> (
            <span data-testid="price-confirm-percent">{describePercent(confirm.percent)}</span>)? This is more than a
            {PRICE_CONFIRMATION_THRESHOLD_PERCENT}% change and new quotes will use it immediately.
          </p>
          <div className="flex gap-3">
            <button type="submit" name="confirm" value="true" className="btn" disabled={pending}>
              Confirm price change
            </button>
            <button type="button" className="btn-secondary" onClick={cancel}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </form>
  );
}

export function MultiplierForm(props: { grade: Grade; label: string; percent: number }) {
  const [state, formAction, pending] = useActionState<AdminFormState, FormData>(updateMultiplierAction, {});
  const inputId = `mult-${props.grade}`;
  return (
    <form action={formAction} className="card flex items-center gap-3 p-4">
      <input type="hidden" name="grade" value={props.grade} />
      <label htmlFor={inputId} className="flex-1 text-sm">
        <strong>Grade {props.grade}</strong> — {props.label}
      </label>
      <input
        id={inputId}
        name="percent"
        type="number"
        min={0}
        max={100}
        step={1}
        defaultValue={props.percent}
        className="field w-20"
      />
      <span className="text-sm text-muted">%</span>
      <button type="submit" className="btn-secondary" disabled={pending}>
        Save
      </button>
      <Status state={state} />
    </form>
  );
}
