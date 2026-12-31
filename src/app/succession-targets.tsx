"use client";
import { developmentOpinion } from "@/lib/development-opinion";

import { useMemo, useState } from "react";
import { ArrowUpRight, GraduationCap, Search, Star } from "lucide-react";
import { getCalendarDate, getClub, getPlayerDetailedPositions, getScoutingReport, scoutPlayer } from "@/lib/game";
import { getWorldPlayerDetails, searchWorldDatabase } from "@/lib/world-database";
import type { Career, Player, Position } from "@/lib/game";

const groups: { label: string; positions: string[]; broad: Position }[] = [
  { label: "Goalkeepers", positions: ["GK", "SGK"], broad: "GK" },
  { label: "Central Defenders", positions: ["DC", "WCB"], broad: "DEF" },
  { label: "Full & Wing Backs", positions: ["DL", "DR"], broad: "DEF" },
  { label: "Midfielders", positions: ["CM", "CDM", "CAM", "CAP"], broad: "MID" },
  { label: "Wingers", positions: ["LW", "RW", "LF", "RF"], broad: "FWD" },
  { label: "Strikers", positions: ["ST", "DST", "Po", "F9"], broad: "FWD" },
];

export default function SquadSuccessionPlanner({ career, setCareer, onPlayerProfile }: {
  career: Career; setCareer: (career: Career) => void; onPlayerProfile: (id: string) => void;
}) {
  const club = getClub(career);
  const [groupIndex, setGroupIndex] = useState(0);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [analysisId, setAnalysisId] = useState("");
  const saved = career.successionTargetsByClub?.[club.id] ?? [];
  const group = groups[groupIndex];
  const playersById = useMemo(() => new Map(career.players.map(p => [p.id, p])), [career.players]);
  const reportsById = useMemo(() => {
    const date = getCalendarDate(career);
    const reports = new Map<string, NonNullable<ReturnType<typeof getScoutingReport>>>();
    for (const report of career.scoutingReports ?? []) {
      if ((report.managerId === career.id || report.clubId === career.clubId) && (!report.availableDate || date >= report.availableDate)) reports.set(report.playerId, report);
    }
    return reports;
  }, [career]);
  const clubNames = useMemo(() => new Map(career.clubs.map(c => [c.id, c.name])), [career.clubs]);
  const candidates = useMemo(() => {
    const ids = new Set([...career.players.filter(p => p.clubId === club.id).map(p => p.id), ...reportsById.keys(), ...(career.successionTargetsByClub?.[club.id] ?? [])]);
    const result: { player: Player; position: string; own: boolean; youth: boolean; ability: number | null; potential: number | null }[] = [];
    for (const id of ids) {
      const player = playersById.get(id) ?? getWorldPlayerDetails(id);
      if (!player || player.retired) continue;
      const own = player.clubId === club.id;
      const report = own ? null : reportsById.get(id);
      if (!own && !report && !(career.successionTargetsByClub?.[club.id] ?? []).includes(id)) continue;
      const detailed = getPlayerDetailedPositions(player);
      const fit = detailed.find(p => group.positions.includes(p.position));
      if (!fit) continue;
      result.push({ player, position: fit?.position ?? player.position, own, youth: own && player.squadLevel !== "First team" && player.age <= 21, ability: own ? player.overall : report?.currentAbility ?? null, potential: own ? player.potential : report?.potential ?? null });
    }
    return result.sort((a,b) => Number(b.youth) - Number(a.youth) || (b.ability ?? 0) - (a.ability ?? 0));
  }, [career, club.id, group, reportsById, playersById]);
  const senior = career.players.filter(p => p.clubId === club.id && (p.squadLevel === "First team" || !p.squadLevel) && (getPlayerDetailedPositions(p).some(d => group.positions.includes(d.position)) || p.position === group.broad && !getPlayerDetailedPositions(p).some(d => groups.some(g => g.positions.includes(d.position))))).sort((a,b) => b.overall-a.overall);
  const update = (id: string) => {
    const next = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id];
    setCareer({ ...career, successionTargetsByClub: { ...career.successionTargetsByClub, [club.id]: next } });
    setNotice(next.includes(id) ? "Added to succession shortlist." : "Removed from succession shortlist.");
  };
  const searchResults = useMemo(() => query.trim().length >= 3 ? searchWorldDatabase(query.trim(), "All players", 0, 20).players : [], [query]);
  const visible = candidates.filter(c => !c.own || c.youth || saved.includes(c.player.id)).filter(c => !query || c.player.name.toLowerCase().includes(query.toLowerCase()));
  const ordered = [...visible].sort((a,b) => Number(saved.includes(b.player.id))-Number(saved.includes(a.player.id)) || Number(b.youth)-Number(a.youth) || (b.ability ?? 0)-(a.ability ?? 0));
  const analysed = senior.find(p => p.id === analysisId) ?? senior[0];
  return <div className="succession-planning">
    <header className="planning-header"><div><p className="eyebrow">SPORTING DIRECTOR</p><h1>Squad Succession</h1><p>Plan the next starter and track academy talent by position.</p></div><div className="planning-count"><strong>{saved.length}</strong><span>Saved targets</span></div></header>
    <nav className="planning-tabs" aria-label="Succession positions">{groups.map((g,i) => <button key={g.label} className={i === groupIndex ? "active" : ""} aria-pressed={i === groupIndex} onClick={() => { setGroupIndex(i); setQuery(""); setNotice(""); }}>{g.label}</button>)}</nav>
    <section className="panel planning-current"><div><p className="eyebrow">CURRENT OPTIONS</p><h2>{group.label}</h2></div>
      <div className="planning-current-layout"><div className="planning-current-table"><table><thead><tr><th>Player</th><th>Pos.</th><th>Age</th><th>OVR</th><th>Potential</th><th>Contract</th></tr></thead><tbody>{senior.map(p => <tr key={p.id} className={analysed?.id === p.id ? "selected" : ""}><td><button className="text-button" onClick={() => setAnalysisId(p.id)}>{p.name}</button></td><td>{p.position}</td><td>{p.age}</td><td>{p.overall}</td><td>{p.potential}</td><td>{p.contractYears}y</td></tr>)}</tbody></table>{!senior.length && <p>No senior cover recorded for this group.</p>}</div>
      {analysed && <aside className="planning-player-analysis"><p className="eyebrow">PLAYER ANALYSIS</p><strong>{analysed.name}</strong><small>{analysed.role ?? analysed.position} · Morale {analysed.morale} · Fitness {analysed.condition ?? 100}%</small>
        {Object.entries(analysed.attributes ?? {}).sort((a,b) => b[1]-a[1]).slice(0,4).map(([name,value]) => <div className="analysis-attribute" key={name}><span>{name.replace(/([A-Z])/g," $1")}</span><i><b style={{width: value + "%"}}/></i><b>{value}</b></div>)}
        <button className="button button-secondary button-small" onClick={() => onPlayerProfile(analysed.id)}>Full Profile</button>
      </aside>}</div>
    </section>
    <section className="panel planning-targets"><div className="planning-target-heading"><div><p className="eyebrow">REPLACEMENT PLAN</p><h2>Top five successors</h2><p>Academy prospects and completed scouting reports. Saved targets appear first.</p></div><label><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a successor" aria-label="Find a successor" /></label></div>
      {notice && <p role="status">{notice}</p>}
      <div className="planning-target-list">{ordered.slice(0, query ? 30 : 5).map((c,i) => <article key={c.player.id}><span className="planning-rank">{String(i+1).padStart(2,"0")}</span><div><button className="planning-name" onClick={() => onPlayerProfile(c.player.id)}>{c.player.name} <ArrowUpRight size={13}/></button><small>{c.position} · Age {c.player.age} · {c.youth ? "Academy" : c.own ? club.name : c.player.clubId ? clubNames.get(c.player.clubId) ?? "Other club" : "Free agent"}</small></div><div className="planning-rating"><span>Ability</span><strong>{c.ability ?? "—"}</strong></div><div className="planning-rating"><span>Development Outlook</span><strong>{c.own ? developmentOpinion(c.potential, 75) : developmentOpinion(c.potential, reportsById.get(c.player.id)?.confidence ?? 0)}</strong></div><div className="planning-actions"><button onClick={() => update(c.player.id)} aria-pressed={saved.includes(c.player.id)}><Star size={14}/> {saved.includes(c.player.id) ? "Remove" : "Save"}</button>{!c.own && <button disabled={career.unemployed || Boolean(career.ownershipCareer)} onClick={() => { const next = scoutPlayer(career, c.player.id, true); if (next !== career) { setCareer(next); setNotice("Updated scouting report commissioned."); } else setNotice("Scouting unavailable or already assigned. Check your scouting budget."); }}>Scout again</button>}</div></article>)}</div>
      {!ordered.length && <div className="planning-empty"><GraduationCap size={22}/><strong>No matching successors yet</strong><span>Scout external players or develop your academy to build this list.</span></div>}
    </section>
    {!!saved.length && <section className="panel planning-targets"><p className="eyebrow">SAVED FOR THIS CLUB</p><h2>Succession shortlist</h2><p>All saved targets remain visible across positions.</p>
      <div className="planning-target-list">{saved.map(id => {
        const player = playersById.get(id) ?? getWorldPlayerDetails(id);
        const report = reportsById.get(id);
        return <article key={id}><span className="planning-rank">★</span><div><button className="planning-name" onClick={() => onPlayerProfile(id)}>{player?.name ?? id}</button><small>{player?.position ?? "Unknown position"}</small></div>
          <div className="planning-rating"><span>Ability</span><strong>{player?.clubId === club.id ? player.overall : report?.currentAbility ?? "—"}</strong></div>
          <div className="planning-actions"><button onClick={() => update(id)}>Remove</button></div></article>;
      })}</div></section>}
    {query.trim().length >= 3 && <section className="panel planning-targets"><p className="eyebrow">WORLD PLAYER SEARCH</p><h2>Find a new target</h2><p>Save a player to this club’s plan. Ratings appear after scouting.</p><div className="planning-target-list">{searchResults.map(p => <article key={p.id}><span className="planning-rank">•</span><div><strong>{p.name}</strong><small>{p.country} · Age {p.age} · {p.leagueName}</small></div><div className="planning-rating"><span>Position</span><strong>{p.position}</strong></div><div className="planning-actions"><button onClick={() => onPlayerProfile(p.id)}>Profile</button><button disabled={career.unemployed || Boolean(career.ownershipCareer)} onClick={() => { const next = scoutPlayer(career, p.id); if (next !== career) { setCareer(next); setNotice("Scouting commissioned."); } else setNotice("Scouting unavailable or already assigned. Check your budget."); }}>Scout</button><button onClick={() => update(p.id)} aria-pressed={saved.includes(p.id)}>{saved.includes(p.id) ? "Remove" : "Save"}</button></div></article>)}</div>{!searchResults.length && <p>No players match this search.</p>}</section>}
  </div>;
}
