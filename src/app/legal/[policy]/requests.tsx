"use client";
import { useState, type FormEvent } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { REFUND_REASONS } from "@/lib/legal-policy";

export default function LegalRequests({ kind }: { kind: "refund" | "privacy" }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const session = await supabase?.auth.getSession();
      const token = session?.data.session?.access_token;
      if (!token) throw new Error("Sign in to your purchasing account to submit a request, or email the trader above.");
      const response = await fetch("/api/legal/requests", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ kind, reason: form.get("reason"), message: form.get("message") }) });
      const result = await response.json() as { reference?: string; error?: string };
      if (!response.ok || !result.reference) throw new Error(result.error ?? "Request could not be sent.");
      setStatus(`Request received. Reference ${result.reference}.`);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Request could not be sent."); }
    finally { setBusy(false); }
  }
  return <form className="legal-request-form" onSubmit={submit}><h2>{kind === "refund" ? "Submit a Refund Request" : "Submit a Privacy Request"}</h2>
    {!isSupabaseConfigured && <p>Online requests are unavailable. Use the trader’s email above.</p>}
    <label>Reason<select name="reason">{(kind === "refund" ? REFUND_REASONS : ["Access", "Correction", "Erasure", "Restriction", "Portability", "Objection", "Complaint", "Other"]).map(reason => <option key={reason}>{reason}</option>)}</select></label>
    <label>Details<textarea name="message" required minLength={10} maxLength={2000} placeholder="Describe your request. Do not include payment card details." /></label>
    <button className="button button-primary" disabled={busy || !isSupabaseConfigured}>{busy ? "Submitting…" : "Submit request"}</button><p role="status">{status}</p>
  </form>;
}
