"use client";

import { useEffect, useRef, useState } from "react";
import type { MatchEvent } from "@/lib/game";
import { reviewIncident } from "@/lib/video-review";

export default function VideoReview({ events }: { events: MatchEvent[] }) {
  const seen = useRef(new Set(events.map(event => event.id)));
  const [enabled, setEnabled] = useState(false);
  const [incident, setIncident] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  useEffect(() => {
    for (const event of events) {
      if (seen.current.has(event.id)) continue;
      seen.current.add(event.id);
      const label = reviewIncident(event);
      if (!enabled || !label) continue;
      const key = [label, event.clubId, event.minute, event.sourceEventId ?? event.playerId].join("/");
      if (seen.current.has(key)) continue;
      seen.current.add(key);
      setIncident(event.minute + "′ · " + label);
      setConfirmed(false);
    }
  }, [enabled, events]);
  useEffect(() => {
    if (!incident) return;
    const timer = window.setTimeout(() => confirmed ? setIncident("") : setConfirmed(true), confirmed ? 1600 : 1800);
    return () => window.clearTimeout(timer);
  }, [incident, confirmed]);
  return <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap",padding:"6px 12px",background:"#122533",color:"white",fontSize:13}}>
    <label><input type="checkbox" checked={enabled} onChange={e => { setEnabled(e.target.checked); setIncident(""); }} /> VAR checks</label>
    {incident && <><strong role="status">{incident} · {confirmed ? "Decision confirmed" : "Checking decision…"}</strong>
      <button type="button" className="button button-secondary" onClick={() => setIncident("")}>Skip</button></>}
  </div>;
}
