"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, ClipboardList } from "lucide-react";
import type { Career } from "@/lib/game";
import { getWorkspaceInsight, type InsightRoute } from "@/lib/workspace-insights";
import { getWorkspaceEvidence } from "@/lib/workspace-evidence";

export default function WorkspaceBriefing({ career, view, onNavigate, onPlayer }: {
  career: Career;
  view: InsightRoute;
  onNavigate: (view: InsightRoute) => void;
  onPlayer: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const briefing = useMemo(() => getWorkspaceInsight(career, view), [career, view]);
  const evidence = useMemo(() => expanded && briefing ? getWorkspaceEvidence(career, view) : null, [career, view, expanded, briefing]);
  if (!briefing) return null;
  return <section className="workspace-briefing" aria-label={briefing.title}>
    <button type="button" className="workspace-briefing-toggle" aria-expanded={expanded}
      aria-controls="workspace-briefing-details" onClick={() => setExpanded(v => !v)}>
      <ClipboardList size={16} aria-hidden="true" />
      <strong>{briefing.title}</strong>
      <span className="workspace-briefing-preview">{briefing.metrics.map(m => `${m.label} · ${m.value}`).join("  /  ")}</span>
      <ChevronDown size={15} className={expanded ? "is-open" : ""} aria-hidden="true" />
    </button>
    {expanded && <div className="workspace-briefing-grid" id="workspace-briefing-details">
      {briefing.metrics.map(m => <article key={m.label}>
        <span>{m.label}</span><strong>{m.value}</strong><p>{m.detail}</p>
        {m.route && m.route !== view && <button type="button" onClick={() => onNavigate(m.route!)}>{m.action ?? "Review"} <ChevronRight size={13} /></button>}
      </article>)}
    </div>}
    {evidence && <section className="workspace-evidence" aria-label={evidence.title}><h3>{evidence.title}</h3>
      {evidence.rows.length ? <div>{evidence.rows.map((row, index) => <article key={row.title + index}>
        {row.playerId ? <button type="button" className="workspace-evidence-player" onClick={() => onPlayer(row.playerId!)}>{row.title}</button> : <strong>{row.title}</strong>}
        <span>{row.detail}</span>{row.value && <b>{row.value}</b>}
      </article>)}</div> : <p>{evidence.empty}</p>}
    </section>}
  </section>;
}
