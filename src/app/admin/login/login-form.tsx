"use client";

import { useActionState } from "react";
import { loginAction, type AdminFormState } from "../actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<AdminFormState, FormData>(loginAction, {});
  return (
    <form action={formAction} className="card space-y-4">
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
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <button type="submit" className="btn" disabled={pending}>
        Sign in
      </button>
    </form>
  );
}
