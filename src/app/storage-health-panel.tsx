"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { getStorageHealth, type StorageHealth } from "@/lib/storage-health";

export function StorageHealthPanel() {
  const [health, setHealth] = useState<StorageHealth | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    void getStorageHealth(navigator.storage).then(result => { if (active) setHealth(result); });
    return () => { active = false; };
  }, []);
  async function protect() {
    setBusy(true);
    try { setHealth(await getStorageHealth(navigator.storage, true)); }
    finally { setBusy(false); }
  }
  const labels = {
    protected: "Persistent storage enabled",
    temporary: "Browser may remove stored saves",
    unsupported: "Storage protection unavailable in this browser",
    unavailable: "Browser storage status could not be checked",
  };
  const formatSize = (bytes: number) => (bytes / 1024 / 1024).toFixed(1) + " MB";
  return <section className="game-setting-card" aria-label="Career storage">
    <span><strong><ShieldCheck size={17} /> Career Storage</strong><small>{health ? labels[health.protection] : "Checking browser storage…"}</small></span>
    {health?.usage != null && health.quota != null && <small>Site storage used: {formatSize(health.usage)} of {formatSize(health.quota)}</small>}
    {health?.protection === "temporary" && <button type="button" className="button button-secondary" disabled={busy} onClick={() => void protect()}>{busy ? "Requesting…" : " Request Storage Protection"}</button>}
    <em>Export a career backup from the save menu regularly. Browser storage can still be cleared by the device owner.</em>
  </section>;
}
