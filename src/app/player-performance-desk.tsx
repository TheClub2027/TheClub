"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Activity, CircleDot, Dumbbell, Goal, Hand, History, Shield, Users } from "lucide-react";
import { getPlayerDetailedPositions, getPlayerFootProfile, getPlayerPersonalityTraits, hasUnresolvedPlayerListingConcern, type Career, type DetailedPosition, type Player, type PlayerAttributeKey } from "@/lib/game";
import { isMatrixAttributeRelevant, matrixAttributeValue, PERFORMANCE_GROUPS } from "@/lib/player-performance-matrix";
import { PlayerPortrait } from "./player-portrait";

const NAMES: Record<DetailedPosition, string> = {
  GK: "Goalkeeper", SGK: "Sweeper goalkeeper", DC: "Centre back", WCB: "Wide centre back",
  DL: "Left back", DR: "Right back", CDM: "Defensive midfielder", CM: "Central midfielder",
  CAM: "Attacking midfielder", CAP: "Advanced playmaker", LW: "Left winger", RW: "Right winger",
  LF: "Left inside forward", RF: "Right inside forward", ST: "Striker", DST: "Deep striker",
  Po: "Poacher", F9: "False nine"
};
const ICONS = [Hand, Shield, Goal, CircleDot, Users, Dumbbell];
type Tab = "profile" | "history" | "management";

export default function PlayerPerformanceDesk({ career, player, known, overall, readAttribute, positionEstimate, management }: {
  career: Career; player: Player; known: boolean; overall: number | null;
  readAttribute: (key: PlayerAttributeKey) => number | undefined;
  positionEstimate?: (position: DetailedPosition, value: number) => number;
  management: ReactNode;
}) {
  const [tab, setTab] = useState<Tab>("profile");
  const [focus, setFocus] = useState<DetailedPosition | null>(null);
  const positions = useMemo(() => {
    if (!known) return [];
    const ranked = getPlayerDetailedPositions(player);
    const included = new Set(ranked.map(entry => entry.position));
    const extras = Object.entries(player.detailedPositionProficiency ?? {})
      .filter(([position, value]) => !included.has(position as DetailedPosition) && typeof value === "number")
      .map(([position, proficiency]) => ({ position: position as DetailedPosition, proficiency: proficiency as number }));
    return [...ranked, ...extras].map(entry => ({
      ...entry, proficiency: positionEstimate ? positionEstimate(entry.position, entry.proficiency) : entry.proficiency
    })).sort((a,b) => b.proficiency-a.proficiency);
  }, [known, player, positionEstimate]);
  const selected = focus && positions.some(p => p.position === focus) ? focus : positions[0]?.position;
  const own = player.clubId === career.clubId || player.retiredFromClubId === career.clubId;
  const traits = own && known ? getPlayerPersonalityTraits(player) : null;
  const foot = getPlayerFootProfile(player).preferredFoot;
  const birthDate = player.dateOfBirth && !Number.isNaN(Date.parse(player.dateOfBirth + "T12:00:00"))
    ? new Date(player.dateOfBirth + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "Unknown";
  const season = player.seasonStats;
  const recent = useMemo(() => {
    const fixtures = [...(career.matchArchive ?? []), ...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])];
    const seen = new Set<string>();
    return fixtures.filter(f => {
      if (!f.played || seen.has(f.id) || !(f.homePlayerIds?.includes(player.id) || f.awayPlayerIds?.includes(player.id))) return false;
      seen.add(f.id); return f.homeGoals !== null && f.awayGoals !== null;
    }).sort((a,b) => b.date.localeCompare(a.date)).slice(0,5).map(f => {
      const home = f.homePlayerIds?.includes(player.id);
      const forGoals = home ? f.homeGoals! : f.awayGoals!;
      const against = home ? f.awayGoals! : f.homeGoals!;
      return { id: f.id, date: f.date, result: forGoals > against ? "W" : forGoals === against ? "D" : "L",
        rating: f.playerMatchRatings?.[player.id] };
    }).reverse();
  }, [career, player.id]);
  const history = player.clubHistory ?? [];
  const marketConcern = own && hasUnresolvedPlayerListingConcern(career, player.id);
  return <div className="performance-desk">
    <header className="performance-hero">
      <div className="performance-portrait"><PlayerPortrait id={player.id} name={player.name} age={player.age} size="large" /></div>
      <div className="performance-identity">
        <div className="performance-kicker">{player.retired ? "CAREER RECORD" : "PLAYER PROFILE"} · {player.nationality ?? "Nationality unknown"}</div>
        <h2 id="player-profile-title">{player.name}</h2>
        <div className="performance-position">{positions[0] ? NAMES[positions[0].position] : player.position} <b>{positions[0]?.position ?? player.position}</b></div>
        <div className="performance-bio">
          {[["Age", String(player.age)], ["Date of birth", birthDate], ["Birthplace", player.birthPlace ?? "Unknown"], ["Preferred foot", foot]].map(([label,value]) =>
            <div key={label}><small>{label}</small><strong>{value}</strong></div>)}
        </div>
      </div>
      <div className="performance-overall"><small>Overall</small><strong>{known ? overall ?? "—" : "—"}</strong><small>Potential {known && own ? player.potential : "—"}</small></div>
    </header>
    <nav className="performance-tabs" aria-label="Player profile views">
      {([["profile","Profile & Attributes"],["history","Club History"],["management","Player Management"]] as const).map(([value,label]) =>
        <button type="button" key={value} aria-current={tab === value ? "page" : undefined} onClick={() => setTab(value)}>{label}</button>)}
    </nav>
    {tab === "profile" && <div className="performance-body">
      {marketConcern && <div className="performance-locked"><Users size={18}/><div><strong>Player conversation</strong><p>Review the player's concerns about their market status.</p></div><button onClick={() => setTab("management")}>Open conversation</button></div>}
      {known && <>
        <section className="performance-roles" aria-label="Accomplished roles">
          <div><span className="performance-kicker">POSITION FAMILIARITY</span><h3>Accomplished roles</h3></div>
          <div className="performance-role-list">{positions.map(({ position, proficiency }) =>
            <button type="button" key={position} aria-pressed={selected === position} onClick={() => setFocus(position)} title={NAMES[position]}>
              <b>{position}</b><strong>{proficiency}%</strong><span aria-hidden="true"><i style={{ width: proficiency + "%" }} /></span>
            </button>)}</div>
        </section>
      </>}
      {!known && <div className="performance-locked"><Shield size={20}/><div><strong>Attributes awaiting scouting</strong><p>Commission a report in Player Management to reveal ratings and position familiarity.</p></div><button onClick={() => setTab("management")}>Open management</button></div>}
        <div className="performance-matrix-heading"><div><h3>Performance Matrix</h3><span>ATTRIBUTE RATINGS · 1–99</span></div>
          {known &&
          <label>Role focus <select aria-label="Role focus for attribute highlights" value={selected ?? ""} onChange={event => setFocus(event.target.value as DetailedPosition)}>
            {positions.map(({position}) => <option key={position} value={position}>{NAMES[position]} ({position})</option>)}
          </select></label>}
        </div>
        <div className="performance-matrix">{PERFORMANCE_GROUPS.map((group, index) => {
          const Icon = ICONS[index];
          return <section className="performance-column" key={group.title}><h4><Icon size={18} />{group.title}</h4>
            {group.items.map(item => {
              const value = matrixAttributeValue(item, readAttribute, key => traits ? traits[key as keyof typeof traits] : undefined);
              const relevant = selected ? isMatrixAttributeRelevant(item, selected) : false;
              return <div className={"performance-attribute" + (relevant ? " is-key" : "")} key={item.key}>
                <span>{item.label}</span><strong aria-label={value === undefined ? "Not scouted" : undefined} style={{ backgroundColor: value === undefined ? undefined : "rgba(119, 205, 63, " + Math.max(0.025, (value-35)/140) + ")" }}>{value ?? ""}</strong>
              </div>;
            })}
          </section>;
        })}</div>
        {known && <p className="performance-key-note"><span /> Underlined attributes are important for the selected position. Some ratings combine related attributes.</p>}
      <section className="performance-season"><div className="performance-season-title"><Activity size={20}/><div><span className="performance-kicker">CURRENT SEASON</span><h3>Season stats</h3></div></div>
        <div className="performance-season-metrics">{[["Appearances",season?.appearances],["Goals",season?.goals],["Assists",season?.assists],["Clean sheets",season?.cleanSheets]].map(([label,value]) =>
          <div key={label}><small>{label}</small><strong>{value ?? "—"}</strong></div>)}</div>
        <div className="performance-form"><small>Recent results</small><div>{recent.length ? recent.map(match => <span key={match.id} data-result={match.result} title={match.date + (match.rating ? " · Rating " + match.rating : "")}>{match.result}</span>) : <em>No recorded matches</em>}</div></div>
      </section>
    </div>}
    {tab === "history" && <div className="performance-body performance-history">
      <div className="performance-matrix-heading"><div><History size={19}/><h3>Club history</h3></div><span>{history.length} registrations</span></div>
      <div className="performance-history-totals">{[["Appearances",player.careerStats?.appearances],["Goals",player.careerStats?.goals],["Assists",player.careerStats?.assists],["Clean sheets",player.careerStats?.cleanSheets]].map(([label,value]) =>
        <div key={label}><small>{label}</small><strong>{value ?? "—"}</strong></div>)}</div>
      {history.length ? <div className="performance-history-table"><table><thead><tr><th>Club</th><th>Period</th><th>Squad</th><th>Apps</th><th>Goals</th><th>Assists</th><th>Clean sheets</th></tr></thead>
        <tbody>{[...history].reverse().map((record,index) => <tr key={(record.clubId ?? record.clubName) + ":" + record.fromSeason + ":" + index}><th>{record.clubName}<small>{record.country}</small></th>
          <td>S{record.fromSeason} – {record.toSeason === null ? "Present" : "S" + record.toSeason}</td><td>{record.squadLevel}</td><td>{record.appearances}</td><td>{record.goals}</td><td>{record.assists}</td><td>{record.cleanSheets}</td></tr>)}</tbody></table></div>
        : <p>No club registrations recorded.</p>}
    </div>}
    {tab === "management" && <div className="performance-management">{management}</div>}
  </div>;
}
