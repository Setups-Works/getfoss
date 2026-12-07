"use client";
import { useActionState } from "react";
import { login } from "@/app/(admin)/admin/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="adm-form">
      <label htmlFor="pw">Admin password</label>
      <input id="pw" name="password" type="password" autoComplete="current-password" autoFocus required />
      {state?.error && <p className="check-msg bad" role="alert">{state.error}</p>}
      <button type="submit" className="btn-dl" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
