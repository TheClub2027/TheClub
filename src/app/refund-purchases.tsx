"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Purchase = { reference: string; product: string; purchasedAt: string | null; refunded: boolean; consentRecorded: boolean;
  window: { deadline: string; daysRemaining: number; pastEstimate: boolean } | null };

export default function RefundPurchases() {
  const [purchases, setPurchases] = useState<Purchase[] | null>(null);
  const [notice, setNotice] = useState("Sign in to view your purchase dates and cancellation estimates.");
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const session = await supabase?.auth.getSession();
        const token = session?.data.session?.access_token;
        if (!token) return;
        const response = await fetch("/api/legal/purchases", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const result = await response.json() as { purchases?: Purchase[]; error?: string };
        if (!response.ok || !result.purchases) throw new Error(result.error ?? "Purchase information unavailable.");
        if (active) { setPurchases(result.purchases); setNotice(result.purchases.length ? "" : "No purchases found for this account."); }
      } catch (error) { if (active) setNotice(error instanceof Error ? error.message : "Purchase information unavailable."); }
    }
    void load();
    const subscription = supabase?.auth.onAuthStateChange(() => { setPurchases(null); setNotice("Reloading purchase information…"); window.setTimeout(() => void load(), 0); });
    return () => { active = false; subscription?.data.subscription.unsubscribe(); };
  }, []);
  return <section className="refund-window"><h2>Purchase Cancellation Window</h2><p role="status">{notice}</p>
    {purchases?.map(purchase => <article key={purchase.reference}><strong>{purchase.product === "full" ? "Full Game" : "Editor"}</strong>
      <p>Payment reference · {purchase.reference}</p>
      {purchase.refunded ? <p>Refund recorded.</p> : purchase.window ? <>
        <p>{purchase.window.pastEstimate ? "Standard 14-day period has passed." : `${purchase.window.daysRemaining} calendar day${purchase.window.daysRemaining === 1 ? "" : "s"} until the estimated end date.`}</p>
        <p>Estimated end · {new Date(purchase.window.deadline + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</p>
        {purchase.consentRecorded && <p>Immediate supply consent was recorded. The change-of-mind right may have ended when supply began.</p>}
      </> : <p>Purchase date unavailable. Please request a review.</p>}
    </article>)}
    <p>These are standard calendar estimates. Weekends, public holidays, missing cancellation information or other legal circumstances may affect the deadline. Faulty or misdescribed content can still qualify for remedies after the standard period. You can submit a request for review at any time.</p>
  </section>;
}
