"use client";
import { useActionState } from "react";
import { addApp } from "@/app/(admin)/admin/actions";

export function AddForm() {
  const [state, action, pending] = useActionState(addApp, undefined);
  return (
    <>
      <form action={action} className="check-form">
        <input name="repo" placeholder="owner/repository, or a github.com link" aria-label="GitHub repository" autoComplete="off" spellCheck={false} required />
        <button type="submit" disabled={pending}>{pending ? "Adding…" : "Add app"}</button>
      </form>
      {state?.error && <p className="check-msg bad">{state.error}</p>}
      {state?.ok && <p className="check-msg ok">{state.ok}</p>}
    </>
  );
}
