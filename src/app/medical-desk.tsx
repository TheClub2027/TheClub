"use client";

import type { Career } from "@/lib/game";

export default function MedicalDesk({ career, onPlayer }: { career: Career; onPlayer: (id: string) => void }) {
  const squad = career.players.filter(p => p.clubId === career.clubId && !p.retired && p.age >= 16);
  const injured = squad.filter(p => (p.injuryWeeksRemaining ?? 0) > 0).sort((a, b) => (b.injuryWeeksRemaining ?? 0) - (a.injuryWeeksRemaining ?? 0));
  const recovering = squad.filter(p => !(p.injuryWeeksRemaining ?? 0) && (p.condition ?? 100) < 80);
  return <div className="medical-desk">
    <header><p className="eyebrow">PLAYER CARE · FIRST TEAM AND DEVELOPMENT</p><h1>Medical</h1><p>Injuries, recovery and player availability.</p></header>
    <div className="medical-metrics">{[["Injured", injured.length], ["Monitoring fitness", recovering.length], ["Available", squad.length - injured.length]].map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
    <section className="panel card-pad"><h2>Injuries and Rehabilitation</h2>
      {injured.length ? <div className="medical-list">{injured.map(p => <button type="button" key={p.id} onClick={() => onPlayer(p.id)}><strong>{p.name}</strong><span>{p.injury ?? "Injury"}</span><b>{p.injuryWeeksRemaining} weeks remaining</b></button>)}</div> : <p>No players are currently recorded as injured.</p>}
    </section>
    <section className="panel card-pad"><h2>Physio Monitoring</h2><p>Players below 80% condition may benefit from recovery work.</p>
      {recovering.length ? <div className="medical-list">{recovering.map(p => <button type="button" key={p.id} onClick={() => onPlayer(p.id)}><strong>{p.name}</strong><span>Condition</span><b>{p.condition}%</b></button>)}</div> : <p>No additional fitness concerns at present.</p>}
    </section>
    <section className="panel card-pad"><h2>Injury History</h2><div className="medical-list">{squad.filter(p => (p.careerInjuryWeeks ?? 0) > 0).sort((a,b) => (b.careerInjuryWeeks ?? 0) - (a.careerInjuryWeeks ?? 0)).map(p => <button type="button" key={p.id} onClick={() => onPlayer(p.id)}><strong>{p.name}</strong><span>Career time injured</span><b>{p.careerInjuryWeeks} weeks</b></button>)}</div>{!squad.some(p => (p.careerInjuryWeeks ?? 0) > 0) && <p>No recorded injury history yet.</p>}</section>
  </div>;
}
