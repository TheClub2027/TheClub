"use client";
import { getBoardPressureSignals, getClub, getMediaOffice, type Career } from "@/lib/game";

export default function ManagerPressure({ career }: { career: Career }) {
  const club = getClub(career), signals = getBoardPressureSignals(career), media = getMediaOffice(career);
  const metrics = [
    ["Board Confidence", club.boardTrust, "Board support for the current project."],
    ["Supporter Confidence", club.supporterConfidence, "Support reflects results and club expectations."],
    ["Squad Support", signals.averageRapport, "Average player rapport with the manager."],
    ["Media Sentiment", media.score, "Recent results and public statements affect coverage."],
    ["Performance Pressure", Math.min(100, signals.form * 14 + signals.expectations * 8), "Higher values indicate greater performance concern."],
    ["Financial Pressure", Math.max(0, Math.min(100, 35 - club.balance / Math.max(1, club.wageBudget) * 5)), "Estimated from available cash and wage commitments."],
  ] as const;
  return <section className="media-office" aria-label="Manager Pressure"><div><h2>Manager Pressure</h2><strong>{Math.round(career.pressure ?? 18)} / 100</strong><p>Higher values indicate more pressure on the manager.</p></div>
    {metrics.map(([label, value, reason]) => <div key={label}><h3>{label}</h3><strong>{Math.round(value)} / 100</strong><div className="pressure-metric-track"><i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div><p>{reason}</p></div>)}
    <div><h3>Recent Changes</h3>{media.drivers.length ? media.drivers.map(e => <p key={e.id}>{e.date} · {e.detail}</p>) : <p>Changes appear as the season progresses.</p>}</div>
  </section>;
}
