"use client";
import { useState } from "react";
import { addCareerCommitment, settleCareerCommitment, renegotiateCareerCommitment, getCalendarDate, type Career } from "@/lib/game";
import { isFutureCommitmentDeadline } from "@/lib/career-accountability";

export default function CareerAccountability({ career, setCareer }: { career: Career; setCareer: (c: Career) => void }) {
  const [owner, setOwner] = useState<"Manager" | "Board">("Manager");
  const [subject, setSubject] = useState<"Budget" | "Facilities" | "Authority" | "Objectives">("Objectives");
  const [detail, setDetail] = useState("");
  const [deadline, setDeadline] = useState("");
  const [resolution, setResolution] = useState("");
  const [revisedDeadline, setRevisedDeadline] = useState("");
  const [activeId, setActiveId] = useState("");
  const entries = (career.careerCommitments ?? []).filter(c => c.clubId === career.clubId);
  const connections = (career.careerConnections ?? []).filter(c => c.clubId === career.clubId);
  return <section className="media-office" aria-label="Career Commitments"><div><h2>Commitment Ledger</h2><p>Record and review agreements made between the manager and board.</p>
    {entries.map(c => <details key={c.id}><summary>{c.owner} · {c.subject} · {c.status}</summary><p>{c.detail}</p><small>Due {c.deadline} · {c.resolution}</small>
      {c.status === "Active" && <div onFocus={() => { if (activeId !== c.id) { setActiveId(c.id); setResolution(""); setRevisedDeadline(""); } }}><input aria-label="Resolution detail" value={activeId === c.id ? resolution : ""} onChange={e => setResolution(e.target.value)} placeholder="Record the outcome or revised agreement" />
        {(["Kept", "Broken"] as const).map(status => <button key={status} disabled={activeId !== c.id || !resolution.trim()} onClick={() => { setCareer(settleCareerCommitment(career, c.id, status, resolution)); setResolution(""); }}>{status}</button>)}
        <label>Revised Deadline<input type="date" value={activeId === c.id ? revisedDeadline : ""} onChange={e => setRevisedDeadline(e.target.value)} /></label>
        <button disabled={activeId !== c.id || !resolution.trim() || !isFutureCommitmentDeadline(revisedDeadline, getCalendarDate(career))} onClick={() => { const next = renegotiateCareerCommitment(career, c.id, resolution, revisedDeadline); if (next !== career) { setCareer(next); setResolution(""); setRevisedDeadline(""); } }}>Renegotiate</button></div>}
    </details>)}{!entries.length && <p>No commitments recorded.</p>}</div>
    <form onSubmit={e => { e.preventDefault(); const next = addCareerCommitment(career, owner, subject, detail, deadline); if (next !== career) { setCareer(next); setDetail(""); } }}>
      <h3>Record Agreement</h3><label>Commitment From<select value={owner} onChange={e => setOwner(e.target.value as typeof owner)}><option>Manager</option><option>Board</option></select></label>
      <label>Subject<select value={subject} onChange={e => setSubject(e.target.value as typeof subject)}>{["Budget", "Facilities", "Authority", "Objectives"].map(s => <option key={s}>{s}</option>)}</select></label>
      <label>Agreement<input required maxLength={280} value={detail} onChange={e => setDetail(e.target.value)} /></label><label>Deadline<input required type="date" value={deadline} onChange={e => setDeadline(e.target.value)} /></label><button className="button button-secondary">Record</button>
    </form><div><h3>Relationship History</h3>{connections.length ? connections.map(c => <p key={c.subjectId}>{c.name} · {c.trust}/100 · {c.reason}</p>) : <p>Board relationship changes will appear here.</p>}</div>
  </section>;
}
