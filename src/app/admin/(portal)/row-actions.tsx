"use client";

import { Banknote, BadgeCheck, CircleCheck, PackageOpen, PhoneCall, Save } from "lucide-react";
import { useActionState } from "react";
import { GRADES } from "@/domain/pricing";
import {
  enquiryStatusAction,
  gradeAction,
  lotStatusAction,
  markPaidAction,
  markReceivedAction,
  type RowActionState,
} from "../actions";

type Action = (prev: RowActionState, data: FormData) => Promise<RowActionState>;

/** Icon per step, matching the stage icons elsewhere (decoration only; the button name is the label). */
function StepIcon({ action, status }: { action: string; status?: string }) {
  const props = { size: 13, "aria-hidden": true } as const;
  if (action === "received") return <PackageOpen {...props} />;
  if (action === "paid") return <Banknote {...props} />;
  if (action === "lot") return <BadgeCheck {...props} />;
  return status === "contacted" ? <PhoneCall {...props} /> : <CircleCheck {...props} />;
}

function Err({ state }: { state: RowActionState }) {
  return state.error ? (
    <p role="alert" className="text-xs text-destructive">
      {state.error}
    </p>
  ) : null;
}

/** One-click step for a row (hidden id + fixed values). */
export function StepButton({
  action,
  id,
  label,
  values = {},
}: {
  action: "received" | "paid" | "enquiry" | "lot";
  id: string | number;
  label: string;
  values?: Record<string, string>;
}) {
  const fn: Action = {
    received: markReceivedAction,
    paid: markPaidAction,
    enquiry: enquiryStatusAction,
    lot: lotStatusAction,
  }[action];
  const [state, formAction, pending] = useActionState(fn, {});
  return (
    <form action={formAction} className="space-y-1">
      <input type="hidden" name="id" value={id} />
      {Object.entries(values).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button type="submit" className="sui-btn sui-btn-outline text-xs whitespace-nowrap" disabled={pending}>
        <StepIcon action={action} status={values.status} />
        {pending ? "Saving…" : label}
      </button>
      <Err state={state} />
    </form>
  );
}

/** Inspection: confirm the grade, or regrade with a reason the customer will see. */
export function GradeForm({ id, quotedGrade, device }: { id: string; quotedGrade: string; device: string }) {
  const [state, formAction, pending] = useActionState(gradeAction, {});
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <div>
        <label htmlFor={`grade-${id}`} className="sr-only">
          Inspected grade for {device}
        </label>
        <select id={`grade-${id}`} name="finalGrade" defaultValue={quotedGrade} className="field py-1 text-xs">
          {GRADES.map((g) => (
            <option key={g} value={g}>
              Grade {g}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`reason-${id}`} className="sr-only">
          Reason if the grade changed
        </label>
        <input id={`reason-${id}`} name="reason" placeholder="Reason if regraded" className="field py-1 text-xs" />
      </div>
      <button type="submit" className="sui-btn sui-btn-outline text-xs" disabled={pending}>
        <Save size={13} aria-hidden="true" />
        {pending ? "Saving…" : "Save grade"}
      </button>
      <Err state={state} />
    </form>
  );
}
