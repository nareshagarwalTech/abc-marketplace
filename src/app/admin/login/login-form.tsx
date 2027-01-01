"use client";

import { useActionState } from "react";
import { DEFAULT_STAFF_ID, DEPARTMENTS, STAFF } from "@/lib/staff";
import { loginAction, type AdminFormState } from "../actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<AdminFormState, FormData>(loginAction, {});
  return (
    <form action={formAction} className="card space-y-4">
      <div>
        <label htmlFor="staffId" className="label">
          Who are you?
        </label>
        <select id="staffId" name="staffId" className="field" defaultValue={DEFAULT_STAFF_ID}>
          {STAFF.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} · {DEPARTMENTS[s.department]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="passcode" className="label">
          Passcode
        </label>
        <input
          id="passcode"
          name="passcode"
          type="password"
          autoComplete="current-password"
          className="field"
          required
        />
      </div>
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <button type="submit" className="sui-btn sui-btn-primary" disabled={pending}>
        Sign in
      </button>
    </form>
  );
}
