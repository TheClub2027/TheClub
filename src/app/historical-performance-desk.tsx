"use client";

import { useState } from "react";
import { History, Shield } from "lucide-react";
import type { PreCareerPlayerSeason } from "@/lib/historical-football";
import { PlayerPortrait } from "./player-portrait";

export default function HistoricalPerformanceDesk({ player, onClose }: { player: PreCareerPlayerSeason; onClose: () => void }) {
  const [tab, setTab] = useState<"profile" | "history">("profile");
  const metrics = [["Appearances",player.appearances],["Goals",player.goals],["Assists",player.assists],["Clean sheets",player.cleanSheets]] as const;
  return <div className="modal-backdrop player-profile-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="modal-card player-profile-modal performance-modal" role="dialog" aria-modal="true" aria-labelledby="player-profile-title">
      <button className="modal-close" aria-label="Close player profile" onClick={onClose}>×</button>
      <div className="performance-desk">
        <header className="performance-hero">
          <div className="performance-portrait"><PlayerPortrait id={player.id} name={player.name} age={player.age} size="large"/></div>
          <div className="performance-identity"><div className="performance-kicker">HISTORICAL PLAYER · {player.country}</div>
            <h2 id="player-profile-title">{player.name}</h2><div className="performance-position">{player.clubName} <b>{player.position}</b></div>
            <div className="performance-bio">{[["Age",player.age],["Season",player.yearLabel],["League",player.leagueName]].map(([label,value]) =>
              <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
          </div>
          <div className="performance-overall"><small>Overall</small><strong>{player.ability ?? "—"}</strong></div>
        </header>
        <nav className="performance-tabs" aria-label="Historical player views">
          <button aria-current={tab === "profile" ? "page" : undefined} onClick={() => setTab("profile")}>Profile &amp; Attributes</button>
          <button aria-current={tab === "history" ? "page" : undefined} onClick={() => setTab("history")}>Club History</button>
        </nav>
        <div className="performance-body">
          {tab === "profile" ? <>
            <div className="performance-matrix-heading"><div><h3>Performance record</h3><span>{player.yearLabel}</span></div></div>
            <div className="performance-locked"><Shield size={20}/><div><strong>Historical attribute ratings unavailable</strong><p>This archive retains match and club records. Detailed attributes and position familiarity were not recorded.</p></div></div>
            <section className="performance-season"><div className="performance-season-title"><History size={20}/><h3>Season stats</h3></div>
              <div className="performance-season-metrics">{metrics.map(([label,value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
            </section>
          </> : <>
            <div className="performance-matrix-heading"><div><History size={19}/><h3>Club history</h3></div><span>{player.careerHistory.length} seasons</span></div>
            <div className="performance-history-totals">{[["Appearances",player.careerAppearances],["Goals",player.careerGoals],["Assists",player.careerAssists],["Clean sheets",player.careerCleanSheets]].map(([label,value]) =>
              <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
            <div className="performance-history-table"><table><thead><tr><th>Club</th><th>Season</th><th>League</th><th>Apps</th><th>Goals</th><th>Assists</th><th>Clean sheets</th></tr></thead>
              <tbody>{[...player.careerHistory].reverse().map((record,index) => <tr key={record.season + ":" + record.clubId + ":" + index}><th>{record.clubName}<small>{record.country}</small></th><td>{record.yearLabel}</td><td>{record.leagueName}</td><td>{record.appearances}</td><td>{record.goals}</td><td>{record.assists}</td><td>{record.cleanSheets}</td></tr>)}</tbody>
            </table></div>
            {player.cupHistory.length > 0 && <section className="performance-history-table"><table><thead><tr><th>Cup</th><th>Club</th><th>Apps</th><th>Goals</th><th>Assists</th></tr></thead><tbody>
              {player.cupHistory.map((record,index) => <tr key={record.season + ":" + index}><th>{record.competition}</th><td>{record.clubName}</td><td>{record.appearances}</td><td>{record.goals}</td><td>{record.assists}</td></tr>)}
            </tbody></table></section>}
          </>}
        </div>
      </div>
    </section>
  </div>;
}
