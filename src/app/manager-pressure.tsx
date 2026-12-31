"use client";
import { getBoardPressureSignals, getClub, getClubSackingPoint, getMediaOffice, getStakeholderHistory, getTable, type Career } from "@/lib/game";

export default function ManagerPressure({ career, compact = false }: { career: Career; compact?: boolean }) {
  const club = getClub(career), signals = getBoardPressureSignals(career), media = getMediaOffice(career);
  const history = getStakeholderHistory(career);

  if (compact) {
    const row = getTable(career).find(r => r.clubId === club.id);
    const pressure = Math.round(career.pressure ?? 18);
    const threshold = getClubSackingPoint(club);
    const factors = [
      ["Results", signals.form], ["Press", signals.press * .62],
      ["Supporters", signals.supporters * .65], ["Squad", signals.players * .7],
      ["Dressing room", signals.dressingRoom * .55], ["Board", signals.board * .55],
      ["Expectations", signals.expectations * .8],
    ] as const;
    const signed = (n: number) => n > 0 ? "+" + n : String(n);
    return <section className="hub-pressure" aria-label="Manager pressure">
      <header><span>Manager Pressure</span><strong>{pressure}<small> / 100</small></strong></header>
      <div className="hub-pressure-track" role="meter" aria-label="Manager pressure" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pressure}><i style={{width: pressure + "%"}} /></div>
      <p>{pressure >= threshold ? "Board review threshold reached" : pressure >= 60 ? "High pressure" : pressure >= 35 ? "Under scrutiny" : "Position stable"} · Review threshold {threshold}</p>
      <div className="hub-pressure-stats">
        <div><small>League position</small><b>{row?.played ? "#" + signals.position : "No games"}</b></div>
        <div><small>Board target</small><b>{club.ambition ?? "Top " + club.targetPosition}</b></div>
        <div><small>Winless run</small><b>{career.winlessRun ?? 0} matches</b></div>
        <div><small>Squad rapport</small><b>{signals.averageRapport}/100</b></div>
        <div><small>Board confidence</small><b>{club.boardTrust}/100</b></div>
        <div><small>Supporters</small><b>{club.supporterConfidence}/100</b></div>
      </div>
      <details><summary>Pressure factors &amp; recent changes</summary>
        <p>Current pressure contributions</p><div className="hub-pressure-factors">{factors.map(([name, value]) => <span key={name}>{name} <b>+{value.toFixed(1)}</b></span>)}</div>
        <p>Media sentiment {media.score}/100</p>
        {club.lastStakeholderReaction && <p>Latest board review · {club.lastStakeholderReaction.boardChange > 0 ? "+" : ""}{club.lastStakeholderReaction.boardChange} confidence. {club.lastStakeholderReaction.reason}</p>}
        {history.change ? <p>7-day change · Pressure {signed(history.change.pressure)} · Board {signed(history.change.board)} · Squad {signed(history.change.squad)}</p> : <p>Seven-day trend will appear once enough history is recorded.</p>}
        {history.entries.slice(0, 3).map(e => <p key={e.id}>{e.date} · {e.reason} · Pressure {e.pressure}</p>)}
      </details>
    </section>;
  }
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
    <div><h3>Recent Changes</h3>{history.change && <p>Seven-day change · Board {signed(history.change.board)} · Supporters {signed(history.change.supporters)} · Squad {signed(history.change.squad)} · Media {signed(history.change.media)}</p>}
      {Object.entries(club.boardMemberSentiment ?? {}).map(([id, sentiment]) => <p key={id}><strong>{club.board?.find(member => member.id === id)?.name ?? "Director"} · {Math.round(sentiment.confidence)}/100</strong> · {sentiment.reason}</p>)}
      {history.entries.map(e => <details key={e.id}><summary>{e.date} · {e.reason}</summary><p>Board {e.board} · Supporters {e.supporters} · Squad {e.squad} · Media {e.media} · Pressure {e.pressure}</p></details>)}
      {media.drivers.map(e => <p key={e.id}>{e.date} · {e.detail}</p>)}{!history.entries.length && !media.drivers.length && <p>Changes appear as the season progresses.</p>}</div>
  </section>;
}

function signed(value: number) { return value > 0 ? `+${value}` : String(value); }
