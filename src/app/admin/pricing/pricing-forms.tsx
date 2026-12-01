"use client";

import { useActionState } from "react";
import type { Grade } from "@/domain/pricing";
import { updateBasePriceAction, updateMultiplierAction, type AdminFormState } from "../actions";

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

export function BasePriceForm(props: { deviceId: number; label: string; active: boolean; basePriceDollars: number }) {
  const [state, formAction, pending] = useActionState<AdminFormState, FormData>(updateBasePriceAction, {});
  const inputId = `base-${props.deviceId}`;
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
        id={inputId}
        name="basePriceDollars"
        type="number"
        min={0}
        step={1}
        defaultValue={props.basePriceDollars}
        className="field w-28"
      />
      <button type="submit" className="btn-secondary" disabled={pending}>
        Save
      </button>
      <Status state={state} />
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
