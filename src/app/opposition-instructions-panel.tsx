"use client";

import { getNextFixture, getClub, getUserPlayers, setOppositionInstruction, type Career } from "@/lib/game";
import type { OppositionInstruction } from "@/lib/opposition-instructions";

export function OppositionInstructionsPanel({ career, setCareer }: { career: Career; setCareer: (career: Career) => void }) {
  const fixture = getNextFixture(career);
  if (!fixture) return <section className="panel card-pad"><h2>Opposition instructions</h2><p>No upcoming fixture is available.</p></section>;
  const clubId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const opponent = getClub(career, clubId);
  const opponents = career.players.filter(p => p.clubId === clubId && p.age >= 16 && !p.retired).sort((a, b) => a.position.localeCompare(b.position) || a.name.localeCompare(b.name));
  const markers = getUserPlayers(career).filter(p => p.position !== "GK" && !p.retired);
  const instructions = career.oppositionInstructions?.[clubId] ?? {};
  const update = (playerId: string, patch: Partial<OppositionInstruction>) => {
    setCareer(setOppositionInstruction(career, clubId, playerId, { ...(instructions[playerId] ?? { press: false, forceFoot: "Either" as const }), ...patch }));
  };
  return <section className="panel card-pad opposition-instructions">
    <div className="card-heading"><div><p className="eyebrow">NEXT FIXTURE</p><h2>Opposition instructions</h2></div></div>
    <p>Set individual marking, pressure and which foot to show against {opponent.name}. Instructions apply when these players feature.</p>
    {opponents.length ? <div className="opposition-instruction-list">
      {opponents.map(player => {
        const instruction = instructions[player.id] ?? { press: false, forceFoot: "Either" };
        return <article className="opposition-instruction-row" key={player.id}>
          <div><strong>{player.name}</strong><small>{player.position}</small></div>
          <label>Mark with<select className="compact-select" value={instruction.markerId ?? ""} onChange={e => update(player.id, { markerId: e.target.value || undefined })}>
            <option value="">Zonal cover</option>{markers.map(marker => <option key={marker.id} value={marker.id}>{marker.name}</option>)}
          </select></label>
          <label>Show onto<select className="compact-select" value={instruction.forceFoot} onChange={e => update(player.id, { forceFoot: e.target.value as OppositionInstruction["forceFoot"] })}>
            <option>Either</option><option>Left</option><option>Right</option>
          </select></label>
          <label className="opposition-press-toggle"><input type="checkbox" checked={instruction.press} onChange={e => update(player.id, { press: e.target.checked })} /> Target press</label>
        </article>;
      })}
    </div> : <p>Opponent squad details are currently unavailable.</p>}
  </section>;
}
