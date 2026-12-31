"use client";

import { useState } from "react";
import type { Career } from "@/lib/game";
import { setPlayerRehabPlan } from "@/lib/game";
import { getMedicalInsights } from "@/lib/medical-insights";

type MedicalTab = "availability" | "rehab" | "suspensions" | "history";
export default function MedicalDesk({ career, onPlayer, setCareer }: { career: Career; onPlayer: (id: string) => void; setCareer: (career: Career) => void }) {
  const [tab, setTab] = useState<MedicalTab>("availability");
  const medical = getMedicalInsights(career);
  const { players: squad, injured, recovering, suspended, history } = medical;
  const tabs: {id: MedicalTab; label: string; count: number}[] = [
    { id: "availability", label: "Injuries & Rehab", count: injured.length },
    { id: "rehab", label: "Physio Monitoring", count: recovering.length },
    { id: "suspensions", label: "Suspensions", count: suspended.length },
    { id: "history", label: "Injury History", count: history.length },
  ];
  const rows = tab === "availability" ? injured : tab === "rehab" ? recovering : tab === "suspensions" ? suspended : history;
  return <div className="medical-desk">
    <header><p className="eyebrow">PLAYER CARE</p><h1>Medical</h1><p>First team and development availability</p></header>
    <div className="medical-metrics">{[["Injured", injured.length], ["Monitoring fitness", recovering.length], ["Available", squad.length - injured.length]].map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
    <section className="medical-impact"><strong>Next Match Availability</strong><span>{medical.nextFixture ? medical.fixtureAffected.length + " injured players have estimated returns after " + medical.nextFixture.date : "No upcoming fixture scheduled"}</span><span>{medical.selectedInjured.length} injured players in the current matchday selection</span>{medical.nextFixture && <span>{medical.fixtureSuspended.length} suspended for this competition · {medical.selectedSuspended.length} selected</span>}</section>
    <nav className="medical-tabs" aria-label="Medical sections">{tabs.map(item => <button type="button" key={item.id} aria-pressed={tab === item.id} onClick={() => setTab(item.id)}>{item.label} · {item.count}</button>)}</nav>
    <section className="panel card-pad">
      <h2>{tabs.find(item => item.id === tab)?.label}</h2>
      <p>{tab === "availability" ? "Players currently unavailable and their estimated recovery times." : tab === "rehab" ? "Players below 80% condition may benefit from recovery work." : tab === "suspensions" ? "Suspensions apply to the competition in which the ban was issued." : "Total recorded time injured across each player's career."}</p>
      {tab === "availability" && injured.length > 0 && <p>Choose a recovery plan once per injury. Accelerated recovery increases risk during the return window. Suspected concussions cannot be accelerated.</p>}
      {rows.length ? <div className="medical-list">{rows.map(p => <div key={p.id}><button type="button" onClick={() => onPlayer(p.id)}>
        <strong>{p.name}</strong><span>{tab === "availability" ? p.injury ?? "Injury" : tab === "rehab" ? "Condition" : tab === "suspensions" ? "Competition ban" : "Career time injured"}</span>
        <b>{tab === "availability" ? (p.injuryWeeksRemaining ?? 0) + " weeks · est. " + (medical.returnDate(p) ?? "unknown") : tab === "rehab" ? (p.condition ?? 100) + "%" : tab === "suspensions" ? p.suspensionMatchesRemaining + " matches" : p.careerInjuryWeeks + " weeks"}</b>
      </button>{tab === "availability" && (p.rehabPlan ? <small> {p.rehabPlan} plan</small> : <label> Recovery plan <select defaultValue="" onChange={e => { if (e.target.value) setCareer(setPlayerRehabPlan(career, p.id, e.target.value as "Conservative" | "Standard" | "Accelerated")); }}><option value="" disabled>Choose plan</option><option>Conservative</option><option>Standard</option><option disabled={/concussion|head/i.test(p.injury ?? "")}>Accelerated</option></select></label>)}</div>)}</div> : <p>{tab === "availability" ? "No players are currently recorded as injured." : tab === "rehab" ? "No additional fitness concerns at present." : tab === "suspensions" ? "No current suspensions recorded." : "No recorded injury history yet."}</p>}
    </section>
  </div>;
}

