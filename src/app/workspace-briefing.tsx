"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ClipboardList, ChevronRight, X } from "lucide-react";
import type { Career } from "@/lib/game";
import { getWorkspaceInsight, type InsightRoute } from "@/lib/workspace-insights";
import { getWorkspaceEvidence } from "@/lib/workspace-evidence";

export default function WorkspaceBriefing({ career, view, onNavigate, onPlayer, onHelp }: {
  career: Career;
  view: string;
  onNavigate: (view: InsightRoute) => void;
  onPlayer: (id: string) => void;
  onHelp: () => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLElement>(null);
  const [activeView, setActiveView] = useState(view);
  const visible = open && activeView === view;
  useEffect(() => {
    if (!visible) return;
    close.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
      if (event.key === "Tab") {
        const items = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], select:not([disabled]), input:not([disabled]), [tabindex="0"]') ?? []);
        if (!items.length) return;
        if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus(); }
        else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [visible]);
  const dismiss = () => { setOpen(false); trigger.current?.focus(); };
  return <>
    <button ref={trigger} type="button" className="workspace-review-trigger" aria-label="Workspace briefing" aria-haspopup="dialog" aria-expanded={visible}
      onClick={() => { setActiveView(view); setOpen(true); }}><ClipboardList size={15} /><span>Briefing</span></button>
    {visible && createPortal(<div className="workspace-review-overlay" onMouseDown={dismiss}>
      <section ref={dialog} className="workspace-review-dialog" role="dialog" aria-modal="true" aria-label="Workspace briefing" onMouseDown={e => e.stopPropagation()}>
        <button ref={close} type="button" className="workspace-review-close" aria-label="Close briefing" onClick={dismiss}><X size={18}/></button>
        <button type="button" className="workspace-review-help" onClick={() => { dismiss(); onHelp(); }}>Help for this workspace <ChevronRight size={13}/></button>
        <BriefingContent career={career} view={view} onNavigate={route => { dismiss(); onNavigate(route); }} onPlayer={id => { dismiss(); onPlayer(id); }} />
      </section>
    </div>, document.body)}
  </>;
}

function BriefingContent({ career, view, onNavigate, onPlayer }: {
  career: Career; view: string; onNavigate: (view: InsightRoute) => void; onPlayer: (id: string) => void;
}) {
  const briefing = getWorkspaceInsight(career, view);
  const evidence = briefing ? getWorkspaceEvidence(career, view as InsightRoute) : null;
  if (!briefing) return <><h2>Workspace briefing</h2><p>No additional briefing is available for this workspace.</p></>;
  return <>
    <p className="workspace-review-kicker">Workspace intelligence</p>
    <h2>{briefing.title}</h2>
    <div className="workspace-review-metrics">{briefing.metrics.map(m => <article key={m.label}>
      <small>{m.label}</small><strong>{m.value}</strong><p>{m.detail}</p>
      {m.route && m.route !== view && <button type="button" onClick={() => onNavigate(m.route!)}>{m.action ?? "Review"} <ChevronRight size={13}/></button>}
    </article>)}</div>
    {evidence && <section className="workspace-review-evidence"><h3>{evidence.title}</h3>
      {evidence.rows.length ? evidence.rows.map((r,i) => <div key={r.title + i}>
        {r.playerId ? <button type="button" onClick={() => onPlayer(r.playerId!)}>{r.title}</button> : <strong>{r.title}</strong>}
        <span>{r.detail}</span>{r.value && <b>{r.value}</b>}
      </div>) : <p>{evidence.empty}</p>}
    </section>}
  </>;
}
