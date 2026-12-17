"use client";

import { academyAgeGroup, academyDevelopmentAssessment } from "@/lib/youth-development";
import type { Player } from "@/lib/game";
import type { ReactNode } from "react";

export function YouthDevelopmentCard({ player, onPlayer }: { player: Player; onPlayer: (id: string) => void }) {
  const assessment = academyDevelopmentAssessment(player.id, player.age, player.overall);
  return <div className="academy-development-row">
    <button className="player-profile-link" onClick={() => onPlayer(player.id)}>{player.name}</button>
    <span>Age {player.age} · {academyAgeGroup(player.age)} · {assessment.phase}</span>
    <small>Ball skills {assessment.ballSkills} · Movement {assessment.movement} · Decisions {assessment.decisions} · Teamwork {assessment.teamwork}</small>
  </div>;
}

export function AcademyAgeGroups({ players, onPlayer, renderPlayer }: { players: Player[]; onPlayer: (id: string) => void; renderPlayer: (player: Player) => ReactNode }) {
  const groups = new Map<string, Player[]>();
  const seen = new Set<string>();
  for (const player of players) {
    if (seen.has(player.id)) continue;
    seen.add(player.id);
    const group = academyAgeGroup(player.age, player.squadLevel === "First team");
    groups.set(group, [...(groups.get(group) ?? []), player]);
  }
  const order = ["Under 6s", ...Array.from({ length: 9 }, (_, index) => `Under ${index + 7}s`), "Under 16s", "Under 18s", "Under 21s", "Reserves", "First team"];
  return <section className="academy-age-groups" aria-label="Academy age groups">
    {order.filter(group => groups.has(group)).map(group => <details className="academy-age-group" key={group}>
      <summary><span className="academy-group-title"><strong>{group}</strong><small>Development squad</small></span>
        <span className="academy-group-count">{groups.get(group)!.length} players</span></summary>
      <div className="youth-player-list">{groups.get(group)!.map(player => {
        return player.age >= 16 ? <div key={player.id}>{renderPlayer(player)}</div> : <YouthDevelopmentCard key={player.id} player={player} onPlayer={onPlayer} />;
      })}</div>
    </details>)}
  </section>;
}
