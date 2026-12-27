"use client";
import { useState } from "react";
import type { Player } from "@/lib/game";
import { reviewSquadDepth, type DepthPosition } from "@/lib/squad-depth-review";
import "./squad-depth-review.css";

export default function SquadDepthReview({ players, lineup, positionsFor, unavailable, onPlayerProfile, formation }: {
  players: Player[]; lineup: string[]; formation: string;
  positionsFor: (player: Player) => readonly DepthPosition[];
  unavailable: (player: Player) => boolean;
  onPlayerProfile: (id: string) => void;
}) {
  const units = reviewSquadDepth(players, lineup, positionsFor, unavailable, formation);
  const [selected, setSelected] = useState(0);
  const unit = units[selected];
  return <section className="panel depth-review" aria-label="Squad depth review">
    <header><div><p className="eyebrow">SQUAD PLANNING</p><h2>Position depth</h2></div>
      <p>{formation} · one player per slot · minimum fit 65</p></header>
    <div className="depth-review-body">
      <div className="depth-review-units" role="group" aria-label="Position groups">
        {units.map((item, index) => <button type="button" key={item.name} aria-pressed={selected === index}
          className={selected === index ? "active" : ""} onClick={() => setSelected(index)}>
          <strong>{item.name}</strong><span className={"depth-status " + item.status.toLowerCase()}>{item.status}</span>
          <small>{item.startingCover}/{item.required} starters · {item.reserveCover}/{item.required} cover</small>
        </button>)}
      </div>
      <div className="depth-review-detail"><h3>{unit.name}</h3>
        <p>{unit.selected} selected · {unit.unavailable} unavailable · {unit.expiring} contracts with one year or less</p>
        <div className="depth-review-table"><table><thead><tr><th>Player</th><th>Position</th><th>Fit</th><th>Ability</th><th>Status</th><th>Contract</th></tr></thead>
          <tbody>{unit.candidates.map(({ player, position, proficiency, selected: inXI, available }) => <tr key={player.id}>
            <td><button type="button" className="depth-player-link" onClick={() => onPlayerProfile(player.id)}>{player.name}</button></td>
            <td>{position}</td><td>{proficiency}%</td><td>{player.overall}</td>
            <td>{!available ? "Unavailable" : inXI ? "Starting XI" : player.squadLevel && player.squadLevel !== "First team" ? player.squadLevel : "Cover"}</td>
            <td>{player.contractYears} yr</td></tr>)}</tbody></table>
          {!unit.candidates.length && <p>No players meet the position proficiency threshold.</p>}
        </div>
      </div>
    </div>
    <small>Cover is allocated across the formation without reusing players. Reserve and academy players are listed but excluded from senior cover.</small>
  </section>;
}
