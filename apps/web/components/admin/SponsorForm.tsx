"use client";
import { useActionState } from "react";
import { addSponsor } from "@/app/(admin)/admin/actions";

const iso = (d: Date) => d.toISOString().slice(0, 10);

export function SponsorForm() {
  const [state, action, pending] = useActionState(addSponsor, undefined);
  const today = new Date();
  const month = new Date(today.getTime() + 30 * 86_400_000);
  return (
    <form action={action} className="adm-spon-form">
      <div><label htmlFor="sp-repo">App (owner/name)</label><input id="sp-repo" name="repo" placeholder="Setups-Works/Naazhi" autoComplete="off" spellCheck={false} required /></div>
      <div><label htmlFor="sp-name">Sponsor (who pays)</label><input id="sp-name" name="sponsor" placeholder="Acme Inc." maxLength={80} required /></div>
      <div><label htmlFor="sp-start">Starts</label><input id="sp-start" name="start" type="date" defaultValue={iso(today)} required /></div>
      <div><label htmlFor="sp-end">Ends</label><input id="sp-end" name="end" type="date" defaultValue={iso(month)} required /></div>
      <div><label htmlFor="sp-amt">Price (private)</label><input id="sp-amt" name="amount" placeholder="$49 / month" maxLength={60} /></div>
      <div><label htmlFor="sp-note">Note (private)</label><input id="sp-note" name="note" placeholder="invoice #, contact…" maxLength={300} /></div>
      {state?.error && <p className="check-msg bad" role="alert" style={{ gridColumn: "1/-1" }}>{state.error}</p>}
      {state?.ok && <p className="check-msg ok" role="status" style={{ gridColumn: "1/-1" }}>{state.ok}</p>}
      <button type="submit" className="btn-dl" disabled={pending}>{pending ? "Adding…" : "Add sponsored listing"}</button>
    </form>
  );
}
