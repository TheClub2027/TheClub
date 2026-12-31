"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";

type LeaseStatus = "off" | "checking" | "active" | "conflict" | "unavailable";

export function useAccountSession(session: Session | null, enabled: boolean) {
  const token = useRef(session?.access_token);
  token.current = session?.access_token;
  const [status, setStatus] = useState<LeaseStatus>("off");
  const generation = useRef(0);
  const request = useCallback(async (action: "claim" | "renew", takeover = false) => {
    const current = generation.current;
    try {
      const response = await fetch("/api/account/session", { method: "POST", cache: "no-store",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token.current },
        body: JSON.stringify({ action, takeover }) });
      if (current === generation.current) setStatus(response.ok ? "active" : response.status === 409 ? "conflict" : "unavailable");
    } catch { if (current === generation.current) setStatus("unavailable"); }
  }, []);
  useEffect(() => {
    generation.current++;
    if (!enabled || !session?.user.id) { setStatus("off"); return; }
    setStatus("checking");
    void request("claim");
    return () => { generation.current++; };
  }, [enabled, session?.user.id, request]);
  useEffect(() => {
    if (status !== "active") return;
    const timer = window.setInterval(() => void request("renew"), 25000);
    return () => window.clearInterval(timer);
  }, [status, request]);
  return { status, retry: () => { setStatus("checking"); void request("claim"); },
    takeover: () => { setStatus("checking"); void request("claim", true); } };
}

export function AccountSessionGate({ status, retry, takeover, signOut }: {
  status: LeaseStatus; retry: () => void; takeover: () => void; signOut: () => void;
}) {
  return <div className="start-screen compact-theme"><section className="welcome-card" role="status">
    <h2>{status === "conflict" ? "Game already open" : status === "checking" ? "Checking your session" : "Session unavailable"}</h2>
    <p>{status === "conflict" ? "Your account is active in another session. Taking over will end gameplay there. Save your progress on that device first." :
      status === "checking" ? "Connecting securely to your account." : "We couldn't verify your active session. Please try again."}</p>
    {status === "conflict" && <button className="button button-primary" onClick={takeover}>Take over session</button>}
    {status !== "checking" && <><button className="button button-secondary" onClick={retry}>Retry</button>
      <button className="button button-secondary" onClick={signOut}>Sign out</button></>}
  </section></div>;
}
